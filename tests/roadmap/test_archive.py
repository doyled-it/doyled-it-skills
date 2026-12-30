"""archive: an epic whose issues are all Done leaves the main views."""

from __future__ import annotations

import json
import re
import unittest

from helpers import SCHEMA, example, issue
from roadmaplib import model, render, validate
from test_render import parse


def all_done(data, epic="ranking"):
    for it in data["issues"]:
        if it["epic"] == epic:
            it["status"] = "done"
    return data


def flow(html: str) -> str:
    return html.split('<svg class="flow"', 1)[1].split("</svg>", 1)[0]


def archive_section(html: str) -> str:
    return html.split('id="archive"', 1)[1].split("</section>", 1)[0]


class Derivation(unittest.TestCase):
    def test_all_done_epic_is_archived(self):
        data = all_done(example())
        self.assertEqual([e["id"] for e in model.archived_epics(data)], ["ranking"])

    def test_epic_with_open_issue_is_not_archived(self):
        self.assertEqual(model.archived_epics(example()), [])

    def test_empty_epic_is_not_archived(self):
        data = example()
        data["epics"].append({"id": "empty-epic", "name": "Empty"})
        self.assertFalse(model.is_archived(data, data["epics"][-1]))

    def test_force_archive_and_force_active(self):
        data = example()
        next(e for e in data["epics"] if e["id"] == "ranking")["archived"] = True
        self.assertEqual([e["id"] for e in model.archived_epics(data)], ["ranking"])
        data = all_done(example())
        next(e for e in data["epics"] if e["id"] == "ranking")["archived"] = False
        self.assertEqual(model.archived_epics(data), [])
        data["epics"].append({"id": "empty-epic", "name": "Empty", "archived": True})
        self.assertEqual([e["id"] for e in model.archived_epics(data)], ["empty-epic"])


class RenderArchive(unittest.TestCase):
    def test_all_done_epic_absent_from_flow_and_present_in_archive(self):
        html = render.render_page(all_done(example()))
        svg = flow(html)
        self.assertNotIn("Better", svg)
        self.assertNotIn("ranking-model", svg)
        self.assertIn("page-design", svg)
        self.assertEqual(len(parse(html).having("rect", "lane")), 2)
        arch = archive_section(html)
        self.assertIn("Better ranking", arch)
        self.assertIn("3 issues", arch)
        self.assertIn("ranking-check", arch)
        self.assertIn("<details", arch)
        self.assertNotIn("open>", arch.split("<summary", 1)[0])
        # Not in the per-epic tables above the archive.
        main = html.split('id="archive"', 1)[0]
        self.assertNotIn("Better ranking", main.split("<h2>Issues by epic</h2>", 1)[1])

    def test_archive_is_last_before_timeline_and_timeline_keeps_entries(self):
        data = all_done(example())
        data["timeline"] = [{"date": "2026-11-01", "title": "Ranking shipped", "text": "done"}]
        html = render.render_page(data)
        self.assertLess(html.index('id="archive"'), html.index("<h2>Timeline</h2>"))
        self.assertIn("Ranking shipped", html)

    def test_no_archive_section_without_archived_epics(self):
        self.assertNotIn('id="archive"', render.render_page(example()))

    def test_explicit_override_archives_open_epic(self):
        data = example()
        next(e for e in data["epics"] if e["id"] == "release-safety")["archived"] = True
        html = render.render_page(data)
        self.assertNotIn("release-checks", flow(html))
        self.assertIn("Safe weekly releases", archive_section(html))

    def test_explicit_false_keeps_done_epic_active(self):
        data = all_done(example())
        next(e for e in data["epics"] if e["id"] == "ranking")["archived"] = False
        html = render.render_page(data)
        self.assertIn("ranking-model", flow(html))
        self.assertNotIn('id="archive"', html)

    def test_active_issue_depending_on_archived_issue_still_renders(self):
        html = render.render_page(all_done(example()))
        self.assertIn("page-ranking", flow(html))

    def test_right_now_ignores_archived_issues(self):
        data = example()
        next(e for e in data["epics"] if e["id"] == "release-safety")["archived"] = True
        now = render.render_page(data).split('id="right-now"', 1)[1].split("</section>", 1)[0]
        self.assertNotIn("release-checks", now)

    def test_archive_shows_done_date_range_from_gate_approvals(self):
        data = all_done(example())
        gates = [{"gate": "D", "passed": True, "approved_by": "lead", "approved_on": "2026-10-02"}]
        issue(data, "click-signals")["gates"] = gates
        issue(data, "ranking-check")["gates"] = [dict(gates[0], approved_on="2026-11-09")]
        issue(data, "ranking-model")["gates"] = [dict(gates[0], approved_on="2026-10-20")]
        self.assertIn("2026-10-02 to 2026-11-09", archive_section(render.render_page(data)))

    def test_release_band_counts_archived_done_issues(self):
        data = all_done(example())
        data["releases"] = [{"id": "v1"}]
        for it in data["issues"]:
            it["release"] = "v1"
        svg = flow(render.render_page(data))
        self.assertIn("of 8 done", svg)


class ValidateArchive(unittest.TestCase):
    def test_archived_epic_adds_no_findings(self):
        kept, archived = all_done(example()), all_done(example())
        kept["epics"][0]["archived"] = False
        archived["epics"][0]["archived"] = True
        self.assertEqual([str(f) for f in validate.check(archived)], [str(f) for f in validate.check(kept)])
        base = [str(f) for f in validate.check(example())]
        forced = example()
        forced["epics"].append({"id": "empty-epic", "name": "Empty", "archived": True})
        self.assertEqual([str(f) for f in validate.check(forced)], base)

    def test_archived_must_be_boolean(self):
        data = example()
        data["epics"][0]["archived"] = "yes"
        self.assertTrue([f for f in validate.check(data) if f.code == "bad-type"])

    def test_gate_checks_still_apply_to_archived_issues(self):
        data = all_done(example())
        issue(data, "click-signals")["gates"] = ["Z"]
        self.assertTrue([f for f in validate.check(data) if f.code == "unknown-gate"])

    def test_schema_documents_archived(self):
        schema = json.loads(SCHEMA.read_text())
        self.assertEqual(schema["$defs"]["epic"]["properties"]["archived"]["type"], "boolean")


if __name__ == "__main__":
    unittest.main()


class ForgeCommandsSkipArchivedSections(unittest.TestCase):
    """publish and sync leave an archived epic's generated section alone but still watch for new work in it."""

    def test_publish_does_not_rewrite_an_archived_epics_section(self):
        from roadmaplib import forge, publish
        from test_publish import NoWrites, gitlab_roadmap, kinds
        from helpers import fixture

        def updates(archived):
            data = gitlab_roadmap()
            next(e for e in data["epics"] if e["id"] == "search-page")["archived"] = archived
            fg = forge.GitLab(NoWrites(fixture("gitlab_publish.json")), host="gitlab.example.com",
                              project="acme/search", group="acme")
            return {a.target for a in kinds(publish.publish(data, fg, apply=False), "update-epic")}

        self.assertIn("search-page", updates(False))
        self.assertNotIn("search-page", updates(True))

    def test_sync_skips_archived_section_notes_but_keeps_drift(self):
        from roadmaplib import forge, sync
        from helpers import fixture
        from test_publish import NoWrites
        from test_sync import drift, sync_roadmap

        def run(archived):
            responses = dict(fixture("gitlab_sync.json"))
            responses["GET groups/acme/epics/10"] = {"id": 510, "iid": 10, "title": "Better ranking",
                                                     "description": "Hand text.", "web_url": "u"}
            fg = forge.GitLab(NoWrites(responses), host="h", project="acme/search", group="acme")
            data = sync_roadmap()
            data["epics"][0]["archived"] = archived
            return sync.sync(data, fg, orca_tasks=[], now="2026-11-17")

        live, gone = run(False), run(True)
        self.assertTrue(any("out of date" in n for n in live.notes))
        self.assertFalse(any("out of date" in n for n in gone.notes))
        self.assertEqual([d.target for d in drift(gone, "unlisted-epic-issue")], ["acme/search#99"])
