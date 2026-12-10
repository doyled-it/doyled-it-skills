"""releases: version fields on the roadmap and its issues (validation and schema)."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from helpers import SCHEMA, fixture, issue
from roadmaplib import model, validate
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


if __name__ == "__main__":
    unittest.main()
