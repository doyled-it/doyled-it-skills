"""releases: version fields on the roadmap and its issues (validation and schema)."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from helpers import FIXTURES, SCHEMA, example, fixture, issue
from roadmaplib import model, render, validate
from test_sync import run_sync, sync_roadmap


def versions() -> dict:
    return fixture("releases-roadmap.json")


def found(data, code):
    return [f for f in validate.check(data) if f.code == code]


class ReleaseValidation(unittest.TestCase):
    def test_valid_releases_pass(self):
        data = versions()
        self.assertEqual([f for f in validate.check(data) if f.level == "error"], [])

    def test_duplicate_release_id(self):
        data = versions()
        data["releases"].append({"id": "v1.4"})
        self.assertTrue(found(data, "bad-release"))

    def test_release_missing_id(self):
        data = versions()
        data["releases"].append({"note": "no id"})
        self.assertTrue(found(data, "bad-release"))

    def test_bad_released_on_date(self):
        for bad in ("2026-13-40", "soon"):
            data = versions()
            data["releases"][1]["released_on"] = bad
            self.assertTrue(found(data, "bad-release"), bad)

    def test_releases_must_be_a_list_of_objects(self):
        data = versions()
        data["releases"] = {"id": "v1"}
        self.assertTrue(found(data, "bad-release"))
        data["releases"] = ["v1"]
        self.assertTrue(found(data, "bad-release"))

    def test_note_must_be_one_line_text(self):
        data = versions()
        data["releases"][1]["note"] = "two\nlines"
        self.assertTrue(found(data, "bad-release"))

    def test_issue_names_unknown_release(self):
        data = versions()
        issue(data, "page-design")["release"] = "v9"
        got = found(data, "unknown-release")
        self.assertEqual([f.where for f in got], ["issues[page-design]"])

    def test_release_without_releases_list(self):
        data = versions()
        del data["releases"]
        self.assertTrue(found(data, "unknown-release"))

    def test_dependency_in_later_release(self):
        data = versions()
        issue(data, "ranking-model")["release"] = "v1.5"
        issue(data, "ranking-check")["release"] = "v1.4"
        got = found(data, "release-order")
        self.assertTrue(got)
        text = got[0].message
        for word in ("ranking-check", "ranking-model", "v1.4", "v1.5"):
            self.assertIn(word, text)

    def test_unversioned_dependency_of_versioned_issue_is_late(self):
        data = versions()
        del issue(data, "click-signals")["release"]
        # click-signals now has no version (last); ranking-model in v1.4 depends on it.
        self.assertTrue(found(data, "release-order"))

    def test_released_version_with_open_issue(self):
        data = versions()
        issue(data, "page-design")["release"] = "v1.3"
        got = found(data, "released-open-issue")
        self.assertTrue(got)
        self.assertIn("page-design", got[0].message)

    def test_release_order_lists_ids_then_none(self):
        data = versions()
        self.assertEqual(validate.release_order(data), ["v1.3", "v1.4", "v1.5"])
        del issue(data, "page-design")["release"]
        self.assertEqual(validate.release_order(data), ["v1.3", "v1.4", "v1.5", None])

    def test_release_order_empty_without_releases(self):
        data = versions()
        del data["releases"]
        self.assertEqual(validate.release_order(data), [])

    def test_schema_lists_releases(self):
        schema = json.loads(SCHEMA.read_text())
        self.assertIn("releases", schema["properties"])
        self.assertIn("release", schema["$defs"]["issue"]["properties"])
        self.assertIn("release", schema["$defs"])


class ReleasesSurviveWrites(unittest.TestCase):
    def test_sync_write_round_trip_keeps_releases(self):
        data = sync_roadmap()
        data["releases"] = [{"id": "v1.3", "released_on": "2026-11-01"}, {"id": "v1.4", "note": "Ranking"}]
        for it in data["issues"]:
            it["release"] = "v1.4"
        issue(data, "click-signals")["release"] = "v1.3"
        issue(data, "click-signals")["status"] = "done"
        report = run_sync(data)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "roadmap.json"
            model.save(path, report.roadmap)
            saved = json.loads(path.read_text())
        self.assertEqual(saved["releases"], data["releases"])
        for it in data["issues"]:
            self.assertEqual(issue(saved, it["id"])["release"], it["release"])


def layout(data):
    norm = model.normalize(data)
    items = model.issues_by_id(norm)
    pos, _top, _h, cols, _total, blocks = render._layout(norm, items)
    return norm, items, pos, cols, blocks


def svg(data):
    norm, items, *_ = layout(data)
    return render._svg(norm, items)


class VersionColumns(unittest.TestCase):
    def test_no_releases_renders_unchanged(self):
        golden = (FIXTURES / "example-render-1.3.0.html").read_text()
        self.assertEqual(render.render_page(example()), golden)
        self.assertEqual(layout(example())[4], [])
        self.assertNotIn("vband", svg(example()))
        self.assertNotIn("vline", svg(example()))

    def test_empty_releases_list_renders_unchanged(self):
        data = example()
        data["releases"] = []
        self.assertEqual(render.render_page(data), (FIXTURES / "example-render-1.3.0.html").read_text())

    def test_issue_pushed_into_its_version_columns(self):
        _n, _i, pos, _cols, blocks = layout(versions())
        self.assertEqual(pos["ranking-model"][0], 1)
        spans = {rel: (a, b) for rel, a, b in blocks}
        self.assertGreaterEqual(pos["ranking-check"][0], spans["v1.5"][0])
        data = versions()
        for rel, (a, b) in spans.items():
            for iid, it in data_items(data).items():
                if it.get("release") == rel:
                    self.assertTrue(a <= pos[iid][0] < b, (iid, rel))
        self.assertLess(spans["v1.4"][1], spans["v1.5"][0] + 1)
        self.assertEqual(spans["v1.4"][1], spans["v1.5"][0])

    def test_blocks_are_contiguous_in_release_order(self):
        *_, blocks = layout(versions())
        self.assertEqual([b[0] for b in blocks], ["v1.3", "v1.4", "v1.5"])
        for (_r, _a, end), (_r2, start, _e) in zip(blocks, blocks[1:]):
            self.assertEqual(end, start)

    def test_one_divider_per_boundary(self):
        self.assertEqual(svg(versions()).count('class="vline"'), 2)
        data = versions()
        data["issues"].append({"id": "loose-end", "title": "Loose end", "epic": "ranking",
                               "status": "to_do", "depends_on": []})
        out = svg(data)
        self.assertEqual(out.count('class="vline"'), 3)
        self.assertIn("No version yet", out)
        self.assertIn("Not assigned · 0 of 1 done", out)

    def test_a_dependency_in_a_later_version_does_not_loop_or_crash(self):
        data = versions()
        issue(data, "ranking-model")["release"] = "v1.5"
        issue(data, "ranking-check")["release"] = "v1.4"
        norm, _items, pos, _cols, blocks = layout(data)
        self.assertEqual([b[0] for b in blocks], ["v1.3", "v1.4", "v1.5"])
        self.assertTrue(svg(data))

    def test_a_version_with_no_issues_keeps_a_visible_column(self):
        data = versions()
        data["releases"].append({"id": "v2.0"})
        *_, blocks = layout(data)
        self.assertEqual(blocks[-1][2] - blocks[-1][1], 1)
        self.assertIn("v2.0", svg(data))


def data_items(data):
    return {i["id"]: i for i in data["issues"]}


class VersionBands(unittest.TestCase):
    def test_shipped_band(self):
        out = svg(versions())
        self.assertIn('class="vband shipped"', out)
        self.assertIn("Released 2026-11-24", out)

    def test_planned_band_counts_done(self):
        out = svg(versions())
        self.assertIn("Ranking, page build, release checks · 0 of 5 done", out)
        self.assertIn("New ranking on the page · 0 of 2 done", out)

    def test_released_with_open_issue_shows_warning(self):
        data = versions()
        issue(data, "page-design")["release"] = "v1.3"
        out = svg(data)
        self.assertIn('class="vband warn"', out)
        self.assertIn("Released, but 1 not done", out)

    def test_long_note_is_clipped_to_the_band(self):
        data = versions()
        data["releases"][2]["note"] = "x" * 300
        out = svg(data)
        self.assertNotIn("x" * 100, out)
        self.assertIn("...", out)

    def test_render_refuses_a_released_version_with_open_issue(self):
        data = versions()
        issue(data, "page-design")["release"] = "v1.3"
        with self.assertRaises(render.RenderError):
            render.render_page(data)

    def test_lanes_start_below_the_band_only_with_versions(self):
        norm = model.normalize(versions())
        _p, top, *_ = render._layout(norm, model.issues_by_id(norm))
        self.assertEqual(min(top.values()), render.BAND_H)
        norm = model.normalize(example())
        _p, top, *_ = render._layout(norm, model.issues_by_id(norm))
        self.assertEqual(min(top.values()), 0)


class VersionPage(unittest.TestCase):
    def test_table_has_version_column(self):
        page = render.render_page(versions())
        self.assertIn('<th scope="col">Version</th>', page)
        self.assertIn("<td>v1.4</td>", page)
        self.assertNotIn(">Version</th>", render.render_page(example()))

    def test_box_label_names_version(self):
        self.assertIn("Version v1.4.", svg(versions()))
        self.assertNotIn("Version v", svg(example()))

    def test_legend_explains_line(self):
        self.assertIn("Version boundary", render.render_page(versions()))
        self.assertNotIn("Version boundary", render.render_page(example()))


if __name__ == "__main__":
    unittest.main()
