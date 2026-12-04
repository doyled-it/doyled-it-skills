"""Regression tests for presentation-superpowers: lint_deck.py and render_deck.sh.

Fixture decks are built with python-pptx at test time; no binary fixtures are
committed. Run with:

    uv run --with python-pptx python tests/presentation/lint_test.py
"""

import json
import os
import re
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[2]
SKILL = ROOT / "plugins/presentation-superpowers/skills/building-presentations"
LINT = SKILL / "scripts/lint_deck.py"
RENDER = SKILL / "scripts/render_deck.sh"
PROSE = ROOT / "plugins/nonfiction-superpowers/skills/writing-human-prose/SKILL.md"

# Built from code points so no literal dash characters sit in the source.
EM_DASH = chr(0x2014)
EN_DASH = chr(0x2013)


def _on_path(tool):
    return any(
        os.access(os.path.join(d, tool), os.X_OK)
        for d in os.environ.get("PATH", "").split(":")
    )


HAVE_RENDER_TOOLS = _on_path("soffice") and _on_path("pdftoppm")

LAYOUT_TITLE_BODY = 1
LAYOUT_SECTION = 2
LAYOUT_TITLE_ONLY = 5
LAYOUT_BLANK = 6


def words(n):
    """n plain filler words."""
    return " ".join(["word"] * n)


def add_slide(
    prs,
    title,
    body=None,
    notes="Spoken story and source.",
    layout=LAYOUT_TITLE_BODY,
    font_pt=None,
    bold_lead=False,
):
    """Add a slide. body is a list of paragraph strings in the body placeholder."""
    slide = prs.slides.add_slide(prs.slide_layouts[layout])
    if slide.shapes.title is not None and title is not None:
        slide.shapes.title.text_frame.text = title
    if body is not None:
        if layout == LAYOUT_TITLE_BODY:
            tf = slide.placeholders[1].text_frame
        else:
            box = slide.shapes.add_textbox(Inches(1), Inches(2), Inches(8), Inches(3))
            tf = box.text_frame
        for i, text in enumerate(body):
            para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            if bold_lead and ": " in text:
                lead, rest = text.split(": ", 1)
                r1 = para.add_run()
                r1.text = lead + ": "
                r1.font.bold = True
                r2 = para.add_run()
                r2.text = rest
                runs = [r1, r2]
            else:
                run = para.add_run()
                run.text = text
                runs = [run]
            if font_pt:
                for run in runs:
                    run.font.size = Pt(font_pt)
    if notes is not None:
        slide.notes_slide.notes_text_frame.text = notes
    return slide


def add_page_number_box(slide, text, left=0.915, top=0.933, width=0.037, height=0.024):
    """A static page-number box with the geometry measured on the v11 deck."""
    prs_w, prs_h = (
        slide.part.package.presentation_part.presentation.slide_width,
        (slide.part.package.presentation_part.presentation.slide_height),
    )
    box = slide.shapes.add_textbox(
        int(prs_w * left), int(prs_h * top), int(prs_w * width), int(prs_h * height)
    )
    box.text_frame.text = text
    return box


def add_chart(slide):
    data = CategoryChartData()
    data.categories = ["a", "b"]
    data.add_series("s", (1, 2))
    slide.shapes.add_chart(
        XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(1), Inches(2), Inches(6), Inches(3), data
    )


def add_textbox(slide, text, top_in=6.0):
    box = slide.shapes.add_textbox(Inches(1), Inches(top_in), Inches(8), Inches(0.5))
    box.text_frame.text = text
    return box


MAIN_TITLES = [
    "The model finds most known flaws in small programs",
    "Larger programs hide flaws from the model",
    "Careful prompts recover some of the missed flaws",
    "More testing should wait for cleaner ground truth",
]


def clean_deck():
    prs = Presentation()
    bodies = [
        ["Small programs are easy.", "The model reads them whole."],
        ["The model skims some large programs and misses calls."],
        ["A short checklist helps."],
        ["We will rerun the test after we fix the noisy labels."],
    ]
    for title, body in zip(MAIN_TITLES, bodies):
        add_slide(prs, title, body)
    add_slide(prs, "Appendix", layout=LAYOUT_SECTION, notes=None)
    add_slide(
        prs, "How the labels were checked by hand", ["Two people read each case."]
    )
    return prs


class LintCase(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self._tmp.name)

    def tearDown(self):
        self._tmp.cleanup()

    def lint(self, prs, *args, name="deck.pptx"):
        path = self.dir / name
        prs.save(path)
        return self.lint_path(path, *args)

    def lint_path(self, path, *args):
        proc = subprocess.run(
            [sys.executable, str(LINT), str(path), "--json", *args],
            check=False,
            capture_output=True,
            text=True,
        )
        report = None
        if proc.stdout.strip().startswith("{"):
            report = json.loads(proc.stdout)
        return proc.returncode, report, proc

    @staticmethod
    def codes(report, severity=None, slide=None):
        return [
            f["code"]
            for f in report["findings"]
            if (severity is None or f["severity"] == severity)
            and (slide is None or f["slide"] == slide)
        ]


class TestCleanAndShape(LintCase):
    def test_clean_deck_has_no_findings(self):
        rc, report, proc = self.lint(
            clean_deck(), "--main-slides", "4", "--format", "both"
        )
        self.assertEqual(rc, 0, proc.stderr)
        self.assertEqual(report["findings"], [], report["findings"])

    def test_json_report_shape_and_config_sources(self):
        _rc, report, _ = self.lint(clean_deck())
        for key in (
            "file",
            "format",
            "main_slides",
            "appendix_slides",
            "slides",
            "findings",
            "summary",
            "config",
        ):
            self.assertIn(key, report)
        self.assertEqual(report["main_slides"], 4)
        self.assertEqual(report["appendix_slides"], 1)
        self.assertTrue(report["config"])
        for name, entry in report["config"].items():
            self.assertTrue(entry.get("source"), f"threshold {name} has no source")
            self.assertRegex(
                entry["source"],
                r"^(proposed|pptx skill|Alley|Ball|Mayer|Knaflic|Wikipedia|writing-human-prose|2Slides|WCAG)",
                f"threshold {name} source must be a named source or 'proposed'",
            )
        for slide in report["slides"]:
            for key in ("number", "title", "words", "section", "has_notes"):
                self.assertIn(key, slide)

    def test_unreadable_file_exits_two(self):
        bad = self.dir / "bad.pptx"
        bad.write_text("not a deck")
        rc, _, proc = self.lint_path(bad)
        self.assertEqual(rc, 2)
        self.assertIn("bad.pptx", proc.stderr)

    def test_text_mode_prints_summary(self):
        path = self.dir / "t.pptx"
        clean_deck().save(path)
        proc = subprocess.run(
            [sys.executable, str(LINT), str(path)],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 0)
        self.assertIn("0 errors", proc.stdout)


class TestTitles(LintCase):
    def test_missing_title_is_error(self):
        prs = clean_deck()
        add_slide(prs, None, ["No title here."], layout=LAYOUT_BLANK)
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 1)
        self.assertIn("title-missing", self.codes(report, "error"))

    def test_empty_title_placeholder_is_error(self):
        prs = Presentation()
        add_slide(prs, "", ["Body."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-missing", self.codes(report, "error"))

    def test_duplicate_titles_error(self):
        prs = clean_deck()
        add_slide(prs, MAIN_TITLES[0], ["Same title again."])
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 1)
        self.assertIn("title-duplicate", self.codes(report, "error"))

    def test_label_title_is_warning_not_failure(self):
        prs = Presentation()
        add_slide(prs, "Results", ["The model found 3 of 5 flaws."])
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 0)
        self.assertIn("title-not-sentence", self.codes(report, "warning"))

    def test_sentence_title_not_flagged(self):
        _rc, report, _ = self.lint(clean_deck())
        self.assertNotIn("title-not-sentence", self.codes(report))

    def test_long_title_warning(self):
        prs = Presentation()
        add_slide(prs, "The model finds " + words(30), ["Body text."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-too-long", self.codes(report, "warning"))

    def test_question_title_warning(self):
        prs = Presentation()
        add_slide(prs, "Does the model find most known flaws?", ["Body text."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-question", self.codes(report, "warning"))

    def test_title_case_warning(self):
        prs = Presentation()
        add_slide(prs, "The Model Finds Most Known Flaws Today", ["Body text."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-case", self.codes(report, "warning"))

    def test_generic_summary_title_warning(self):
        prs = Presentation()
        add_slide(prs, "Key takeaways", ["Body text."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-generic", self.codes(report, "warning"))

    def test_title_colon_share_warning(self):
        prs = Presentation()
        for t in [
            "Models: how they read",
            "Flaws: what they miss",
            "Labels: who checks",
            "Costs: what we pay",
        ]:
            add_slide(prs, t, ["Body text."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-colon-share", self.codes(report, "warning"))


class TestSentenceShape(LintCase):
    def lint_fixture(self, name):
        path = Path(__file__).with_name("fixtures") / f"{name}.json"
        prs = Presentation()
        for row in json.loads(path.read_text()):
            slide = add_slide(prs, row["title"])
            if row.get("label"):
                add_textbox(slide, row["label"], top_in=0.05).height = Inches(0.15)
            for block in row.get("body", []):
                add_textbox(slide, block)
        return self.lint(prs, "--format", "read-ahead")

    def test_approved_main_slide_copy_passes_cadence_checks(self):
        # The source deck's density exception is separate from this check.
        _rc, report, _ = self.lint_fixture("approved_main_slides")
        self.assertFalse(
            {
                "title-comma-pivot",
                "title-reason",
                "title-final-list",
                "label-all-caps",
                "short-sentence-run",
                "title-repeated-opening",
                "title-repeated-template",
                "title-too-long",
                "title-not-sentence",
            }
            & set(self.codes(report)),
            report["findings"],
        )

    def test_rejected_title_sequence(self):
        _rc, report, _ = self.lint_fixture("rejected_titles")
        for code, slides in {
            "title-comma-pivot": [1, 3],
            "title-final-list": [3],
            "title-reason": [4],
            "title-too-long": [1, 2, 3, 4],
        }.items():
            findings = [f for f in report["findings"] if f["code"] == code]
            self.assertEqual([f["slide"] for f in findings], slides, code)
            self.assertTrue(all(f["severity"] == "warning" for f in findings))

    def test_comma_pivot_matches_all_connectors(self):
        prs = Presentation()
        connectors = (
            "but",
            "so",
            "because",
            "while",
            "yet",
            "though",
            "although",
            "whereas",
        )
        for connector in connectors:
            add_slide(prs, f"Capacity fell, {connector} demand rose")
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 0)
        self.assertEqual(
            self.codes(report, "warning").count("title-comma-pivot"), len(connectors)
        )

    def test_because_flags_even_without_a_comma(self):
        prs = Presentation()
        add_slide(prs, "Wait times fell because clinics hired more staff.")
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-reason", self.codes(report, "warning"))
        self.assertNotIn("title-comma-pivot", self.codes(report))

    def test_final_list_accepts_oxford_comma_and_skips_numbers(self):
        prs = Presentation()
        add_slide(prs, "Readers asked about costs, dates, and access.")
        add_slide(prs, "Our records cover 1,200 units and five sites.")
        add_slide(prs, "In June, the team met and agreed on a price.")
        add_slide(prs, "The estimate covers rent, staff time, materials.")
        add_slide(prs, "The schedule, a draft, needs one change.")
        for title in (
            "Clinics cut waits in 2025, and staff gained time and flexibility.",
            "The pilot ran in Boston, then expanded to Austin and Denver.",
            "Reviewers need source code, which the programs lack and models cannot read.",
            "Wait times fell in March, when the new form launched and staff retrained.",
            "Staff, space, and funding limit growth at small clinics.",
            "The clinic closed, chairs and tables still inside.",
        ):
            add_slide(prs, title)
        _rc, report, _ = self.lint(prs)
        self.assertEqual(
            [f["slide"] for f in report["findings"] if f["code"] == "title-final-list"],
            [1, 4],
        )
        self.assertNotIn("title-repeated-template", self.codes(report))

    def test_label_is_above_title_and_contains_more_than_a_short_acronym(self):
        prs = Presentation()
        slide = add_slide(prs, MAIN_TITLES[0], ["BODY CALLOUT"])
        for label in ("TECHNICAL APPROACH", "NASA", "Results and limits"):
            add_textbox(slide, label, top_in=0.05).height = Inches(0.15)
        _rc, report, _ = self.lint(prs)
        hits = [f for f in report["findings"] if f["code"] == "label-all-caps"]
        self.assertEqual(len(hits), 1)
        self.assertIn("TECHNICAL APPROACH", hits[0]["message"])

    def test_short_sentence_run_in_body_and_notes(self):
        prs = Presentation()
        add_slide(
            prs,
            MAIN_TITLES[0],
            ["We stop here. The results hold.", "Start on Monday."],
            notes="Try that again. Read the summary. Send the result.",
        )
        _rc, report, _ = self.lint(prs)
        hits = [f for f in report["findings"] if f["code"] == "short-sentence-run"]
        self.assertEqual(len(hits), 2)
        self.assertTrue(any("body" in f["message"] for f in hits))
        self.assertTrue(any("notes" in f["message"] for f in hits))

    def test_short_sentences_skip_fragments_abbreviations_and_unrelated_boxes(self):
        prs = Presentation()
        slide = add_slide(
            prs,
            MAIN_TITLES[0],
            ["Dr. Patel reviewed 3.5 units.", "One more check."],
            notes="Read it.\nSpoken cue\nSend it. Go home.",
        )
        add_textbox(slide, "Run it again.")
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("short-sentence-run", self.codes(report))

    def test_adjacent_titles_share_an_opening_or_template(self):
        prs = Presentation()
        for title in (
            "Production costs rise in June",
            "Production slows in July",
            "Testing ended, but defects persist",
            "Reviews continued, so staff stayed late",
            "Appendix",
            "Forecasts changed, yet staffing held",
        ):
            add_slide(prs, title)
        _rc, report, _ = self.lint(prs)
        for code, slide in (
            ("title-repeated-opening", 2),
            ("title-repeated-template", 4),
        ):
            self.assertEqual(
                [f["slide"] for f in report["findings"] if f["code"] == code],
                [slide],
            )

    def test_pointer_lists_and_questions_break_short_sentence_runs(self):
        prs = Presentation()
        add_slide(
            prs,
            MAIN_TITLES[0],
            notes="'Which models?' A9. 'Did they just remember?' A5.",
        )
        add_slide(
            prs,
            MAIN_TITLES[1],
            notes="Check the dates. A9. Read the summary. Send the figures.",
        )
        add_slide(
            prs,
            MAIN_TITLES[2],
            notes="Check the dates. Who found them? Send the figures.",
        )
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("short-sentence-run", self.codes(report))

    def test_question_titles_pronouns_and_appendix_skip_repeated_openings(self):
        prs = Presentation()
        for title in (
            "We tested the intake form.",
            "We found two missing fields.",
            "What did staff report?",
            "What did clinics receive?",
            "Appendix",
            "How did we grade the answers?",
            "How did we pick the programs?",
            "Costs increased in March, so staffing changed.",
            "Costs increased in April, but staffing held.",
        ):
            add_slide(prs, title)
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("title-repeated-opening", self.codes(report))
        self.assertIn("title-repeated-template", self.codes(report, "warning", slide=9))


class TestDensity(LintCase):
    def test_main_word_ceiling_is_error(self):
        prs = Presentation()
        add_slide(prs, "The model reads every file in the project", [words(120)])
        rc, report, _ = self.lint(prs, "--format", "read-ahead")
        self.assertEqual(rc, 1)
        self.assertIn("words-main", self.codes(report, "error"))

    def test_projected_ceiling_is_stricter_than_read_ahead(self):
        def deck():
            prs = Presentation()
            add_slide(prs, "The model reads every file in the project", [words(50)])
            return prs

        _rc_read, report_read, _ = self.lint(
            deck(), "--format", "read-ahead", name="a.pptx"
        )
        rc_proj, report_proj, _ = self.lint(
            deck(), "--format", "projected", name="b.pptx"
        )
        self.assertNotIn("words-main", self.codes(report_read))
        self.assertIn("words-main", self.codes(report_proj, "error"))
        self.assertEqual(rc_proj, 1)

    def test_both_format_is_between(self):
        prs = Presentation()
        add_slide(prs, "The model reads every file in the project", [words(70)])
        _rc, report, _ = self.lint(prs, "--format", "both")
        self.assertIn("words-main", self.codes(report, "error"))

    def test_appendix_over_ceiling_is_warning_only(self):
        prs = clean_deck()
        add_slide(prs, "Every raw result for the full run", [words(400)])
        rc, report, _ = self.lint(prs, "--format", "both")
        self.assertEqual(rc, 0, report["findings"])
        self.assertIn("words-appendix", self.codes(report, "warning"))

    def test_divider_slide_is_exempt(self):
        _rc, report, _ = self.lint(clean_deck(), "--main-slides", "4")
        divider = [s for s in report["slides"] if s["section"] == "divider"]
        self.assertEqual(len(divider), 1)
        self.assertEqual(self.codes(report, slide=divider[0]["number"]), [])

    def test_font_below_floor_is_error(self):
        prs = Presentation()
        add_slide(
            prs, "The model reads every file in the project", ["Tiny text."], font_pt=8
        )
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 1)
        self.assertIn("font-too-small", self.codes(report, "error"))

    def test_main_font_below_body_floor_is_warning(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["Small text."],
            font_pt=12,
        )
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 0)
        self.assertIn("font-below-body-floor", self.codes(report, "warning"))

    def test_notes_missing_severity_depends_on_format(self):
        def deck():
            prs = Presentation()
            add_slide(
                prs, "The model reads every file in the project", ["Short."], notes=None
            )
            return prs

        _rc_p, report_p, _ = self.lint(deck(), "--format", "projected", name="p.pptx")
        rc_r, report_r, _ = self.lint(deck(), "--format", "read-ahead", name="r.pptx")
        self.assertIn("notes-missing", self.codes(report_p, "error"))
        self.assertIn("notes-missing", self.codes(report_r, "warning"))
        self.assertEqual(rc_r, 0)

    def test_notes_not_required_in_appendix(self):
        prs = clean_deck()
        add_slide(prs, "Another appendix slide about labels", ["Short."], notes=None)
        _rc, report, _ = self.lint(prs, "--format", "projected")
        self.assertNotIn("notes-missing", self.codes(report))

    def test_chart_slide_without_source_warns(self):
        prs = Presentation()
        slide = add_slide(
            prs,
            "The model finds more flaws with a database",
            None,
            layout=LAYOUT_TITLE_ONLY,
        )
        add_chart(slide)
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 0)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_chart_slide_with_source_is_clean(self):
        prs = Presentation()
        slide = add_slide(
            prs,
            "The model finds more flaws with a database",
            None,
            layout=LAYOUT_TITLE_ONLY,
        )
        add_chart(slide)
        add_textbox(slide, "Source: benchmark run 14, scored per program")
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("source-line-missing", self.codes(report))

    def test_slide_number_box_is_not_counted(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_page_number_box(slide, "1")
        _rc, report, _ = self.lint(prs)
        self.assertEqual(report["slides"][0]["words"], 8 + 1)


class TestTells(LintCase):
    def test_em_dash_in_body_is_error(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["Fast " + EM_DASH + " and wrong."],
        )
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 1)
        self.assertIn("em-dash", self.codes(report, "error"))

    def test_em_dash_in_notes_is_error(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["Fine."],
            notes="Say this " + EM_DASH + " then pause.",
        )
        _rc, report, _ = self.lint(prs)
        self.assertIn("em-dash", self.codes(report, "error"))

    def test_spaced_en_dash_and_double_hyphen_are_errors(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["One " + EN_DASH + " two.", "Three -- four."],
        )
        _rc, report, _ = self.lint(prs)
        self.assertEqual(self.codes(report, "error").count("em-dash"), 2)

    def test_numeric_en_dash_range_is_fine(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["Pages 3" + EN_DASH + "5 cover it."],
        )
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("em-dash", self.codes(report))

    def test_emoji_is_error(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["Great \U0001f680 result."],
        )
        _rc, report, _ = self.lint(prs)
        self.assertIn("emoji", self.codes(report, "error"))

    def test_banned_ai_word_is_error_and_allowable(self):
        def deck():
            prs = Presentation()
            add_slide(
                prs,
                "The model reads every file in the project",
                ["We leverage a robust harness."],
            )
            return prs

        rc, report, _ = self.lint(deck(), name="a.pptx")
        self.assertEqual(rc, 1)
        hits = [f for f in report["findings"] if f["code"] == "ai-banned-word"]
        self.assertTrue(any("leverage" in f["message"] for f in hits))
        _rc2, report2, _ = self.lint(
            deck(),
            "--allow-term",
            "harness",
            "--allow-term",
            "robust",
            "--allow-term",
            "leverage",
            name="b.pptx",
        )
        self.assertNotIn("ai-banned-word", self.codes(report2))

    def test_banned_word_in_title_is_found(self):
        prs = Presentation()
        add_slide(prs, "The model delves into every file", ["Body."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("ai-banned-word", self.codes(report, "error"))

    def test_scoring_word_single_hit_warns(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["This is crucial for reviewers."],
        )
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 0)
        self.assertIn("ai-vocabulary", self.codes(report, "warning"))

    def test_scoring_word_cluster_is_error(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["Crucial gains, enhanced coverage, showcasing vibrant results."],
        )
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 1)
        self.assertIn("ai-vocabulary-cluster", self.codes(report, "error"))

    def test_chatbot_residue_is_error(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["Certainly! Here is the result."],
        )
        _rc, report, _ = self.lint(prs)
        self.assertIn("chatbot-residue", self.codes(report, "error"))

    def test_phrase_patterns_warn(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            [
                "The result is not just fast, but accurate.",
                "It serves as the baseline.",
                "Scores rose, highlighting the gain.",
            ],
        )
        _rc, report, _ = self.lint(prs)
        warn = self.codes(report, "warning")
        self.assertIn("negative-parallelism", warn)
        self.assertIn("fake-copula", warn)
        self.assertIn("trailing-ing-clause", warn)

    def test_closer_slides_are_errors(self):
        for title in ["Thank you", "Questions?", "Q&A", "Thanks!"]:
            with self.subTest(title=title):
                prs = clean_deck()
                add_slide(prs, title, layout=LAYOUT_TITLE_ONLY)
                rc, report, _ = self.lint(prs)
                self.assertIn("closer-slide", self.codes(report, "error"))
                self.assertEqual(rc, 1)

    def test_bold_lead_in_share_warns(self):
        prs = Presentation()
        for t in [
            "The model reads every file in the project",
            "Larger programs hide flaws from it",
        ]:
            add_slide(
                prs, t, ["Speed: fast.", "Cost: low.", "Risk: some."], bold_lead=True
            )
        _rc, report, _ = self.lint(prs)
        self.assertIn("bold-lead-in-share", self.codes(report, "warning"))

    def test_uniform_bullets_warn(self):
        prs = Presentation()
        titles = [
            "The model reads every file in the project",
            "Larger programs hide flaws from it",
            "Careful prompts recover some missed flaws",
            "Cleaner labels should come first today",
        ]
        for t in titles:
            add_slide(
                prs,
                t,
                [
                    "Reads whole files quickly.",
                    "Misses long call chains.",
                    "Needs cleaner labels first.",
                ],
            )
        _rc, report, _ = self.lint(prs)
        warn = self.codes(report, "warning")
        self.assertIn("bullet-count-uniform", warn)
        self.assertIn("bullet-length-uniform", warn)

    def test_varied_bullets_do_not_warn(self):
        _rc, report, _ = self.lint(clean_deck())
        self.assertNotIn("bullet-count-uniform", self.codes(report))
        self.assertNotIn("bullet-length-uniform", self.codes(report))


class TestStructure(LintCase):
    def test_main_slide_count_mismatch_is_error(self):
        rc, report, _ = self.lint(clean_deck(), "--main-slides", "3")
        self.assertEqual(rc, 1)
        self.assertIn("main-count", self.codes(report, "error"))

    def test_main_slide_count_match_passes(self):
        _rc, report, _ = self.lint(clean_deck(), "--main-slides", "4")
        self.assertNotIn("main-count", self.codes(report))

    def test_no_divider_means_every_slide_is_main(self):
        prs = Presentation()
        for t in MAIN_TITLES:
            add_slide(prs, t, ["Body."])
        _rc, report, _ = self.lint(prs, "--main-slides", "3")
        self.assertIn("main-count", self.codes(report, "error"))
        self.assertEqual(report["main_slides"], 4)
        self.assertEqual(report["appendix_slides"], 0)

    def test_backup_divider_is_detected(self):
        prs = Presentation()
        for t in MAIN_TITLES[:2]:
            add_slide(prs, t, ["Body."])
        add_slide(prs, "Backup", layout=LAYOUT_SECTION, notes=None)
        add_slide(prs, "Extra detail on labels", [words(150)])
        rc, report, _ = self.lint(prs, "--format", "both", "--main-slides", "2")
        self.assertEqual(report["main_slides"], 2)
        self.assertEqual(report["appendix_slides"], 1)
        self.assertEqual(rc, 0, report["findings"])
        sections = [s["section"] for s in report["slides"]]
        self.assertEqual(sections, ["main", "main", "divider", "appendix"])

    def test_title_with_appendix_prefix_and_colon_is_not_a_divider(self):
        prs = Presentation()
        add_slide(prs, "Appendix: the model reads every project file", ["Body."])
        _rc, report, _ = self.lint(prs)
        self.assertEqual(report["appendix_slides"], 0)


class TestJargon(LintCase):
    def terms(self, *terms):
        path = self.dir / "terms.txt"
        path.write_text("# terms of art\n" + "\n".join(terms) + "\n")
        return str(path)

    def deck(self, body, title="The model finds most known flaws in small programs"):
        prs = Presentation()
        add_slide(prs, title, [body])
        return prs

    def test_undefined_term_on_main_slide_is_error(self):
        rc, report, _ = self.lint(
            self.deck("F1 reaches 49 percent."), "--jargon", self.terms("F1")
        )
        self.assertEqual(rc, 1)
        self.assertIn("jargon-undefined", self.codes(report, "error"))

    def test_term_defined_with_copula_passes(self):
        body = "F1 is the share of answers that are both correct and complete."
        _rc, report, _ = self.lint(self.deck(body), "--jargon", self.terms("F1"))
        self.assertNotIn("jargon-undefined", self.codes(report))

    def test_term_defined_by_expansion_in_parentheses_passes(self):
        body = "Common Vulnerabilities and Exposures (CVE) are public flaw records."
        _rc, report, _ = self.lint(self.deck(body), "--jargon", self.terms("CVE"))
        self.assertNotIn("jargon-undefined", self.codes(report))

    def test_term_defined_by_appositive_passes(self):
        body = "Ghidra, a free tool for reading compiled programs, found 5 calls."
        _rc, report, _ = self.lint(self.deck(body), "--jargon", self.terms("Ghidra"))
        self.assertNotIn("jargon-undefined", self.codes(report))

    def test_term_in_title_counts(self):
        _rc, report, _ = self.lint(
            self.deck("Short body.", title="Ghidra helps the model find flaws"),
            "--jargon",
            self.terms("Ghidra"),
        )
        self.assertIn("jargon-undefined", self.codes(report, "error"))

    def test_term_matching_is_whole_word_and_case_insensitive(self):
        _rc, report, _ = self.lint(
            self.deck("Cutoffs matter little."), "--jargon", self.terms("cutoff")
        )
        self.assertNotIn("jargon-undefined", self.codes(report))
        _rc, report, _ = self.lint(
            self.deck("The CUTOFF date is fixed."), "--jargon", self.terms("cutoff")
        )
        self.assertIn("jargon-undefined", self.codes(report, "error"))

    def test_appendix_is_exempt(self):
        prs = clean_deck()
        add_slide(prs, "F1 by model for the full run", ["F1 reaches 49 percent."])
        _rc, report, _ = self.lint(prs, "--jargon", self.terms("F1"))
        self.assertNotIn("jargon-undefined", self.codes(report))

    def test_each_undefined_term_gets_its_own_finding(self):
        _rc, report, _ = self.lint(
            self.deck("RVA and SBOM matter."), "--jargon", self.terms("RVA", "SBOM")
        )
        self.assertEqual(self.codes(report, "error").count("jargon-undefined"), 2)


class TestReviewRoundOne(LintCase):
    """Regressions from the first independent review."""

    def test_missing_notes_placeholder_is_a_finding_not_a_crash(self):
        def deck():
            prs = clean_deck()
            notes = prs.slides[1].notes_slide
            placeholder = notes.notes_placeholder
            placeholder._element.getparent().remove(placeholder._element)
            return prs

        rc, report, proc = self.lint(deck(), "--format", "projected", name="p.pptx")
        self.assertEqual(rc, 1, proc.stderr)
        hits = [f for f in report["findings"] if f["code"] == "notes-missing"]
        self.assertEqual([f["slide"] for f in hits], [2])
        self.assertEqual(hits[0]["severity"], "error")
        rc2, report2, _ = self.lint(deck(), "--format", "read-ahead", name="r.pptx")
        self.assertEqual(rc2, 0)
        self.assertIn("notes-missing", self.codes(report2, "warning"))

    def test_visible_divider_text_is_checked_for_dashes_and_banned_words(self):
        prs = clean_deck()
        divider = prs.slides[4]
        self.assertEqual(divider.shapes.title.text_frame.text, "Appendix")
        add_textbox(divider, "Backup " + EM_DASH + " we leverage it", top_in=3)
        rc, report, _ = self.lint(prs, "--main-slides", "4")
        self.assertEqual(rc, 1)
        self.assertEqual(report["slides"][4]["section"], "divider")
        self.assertIn("em-dash", self.codes(report, "error", slide=5))
        self.assertIn("ai-banned-word", self.codes(report, "error", slide=5))

    def test_standalone_value_is_counted_and_needs_a_source(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_textbox(slide, "8", top_in=3)
        _rc, report, _ = self.lint(prs)
        self.assertEqual(report["slides"][0]["words"], 8 + 1 + 1)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_single_percentage_needs_a_source(self):
        prs = Presentation()
        add_slide(
            prs,
            "The model reads every file in the project",
            ["It reached 62% accuracy."],
        )
        _rc, report, _ = self.lint(prs)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_bare_or_inline_source_label_is_not_a_source_line(self):
        for label in ["Source:", "Source:   ", "Figures (Source: run 14) are final"]:
            with self.subTest(label=label):
                prs = Presentation()
                slide = add_slide(
                    prs,
                    "The model reads every file in the project",
                    ["It reached 62% accuracy."],
                )
                add_textbox(slide, label)
                _rc, report, _ = self.lint(prs)
                self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_named_source_line_satisfies_the_check(self):
        prs = Presentation()
        slide = add_slide(
            prs,
            "The model reads every file in the project",
            ["It reached 62% accuracy."],
        )
        add_textbox(slide, "Source: benchmark run 14, scored per program")
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("source-line-missing", self.codes(report))

    def test_slide_number_field_is_chrome(self):
        from lxml import etree
        from pptx.oxml.ns import qn

        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        box = add_textbox(slide, "", top_in=3)
        para = box.text_frame.paragraphs[0]._p
        fld = etree.SubElement(para, qn("a:fld"))
        fld.set("id", "{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}")
        fld.set("type", "slidenum")
        etree.SubElement(fld, qn("a:rPr")).set("lang", "en-US")
        etree.SubElement(fld, qn("a:t")).text = "9"
        _rc, report, _ = self.lint(prs)
        self.assertEqual(report["slides"][0]["words"], 8 + 1)
        self.assertNotIn("source-line-missing", self.codes(report))

    def test_three_word_claim_is_a_sentence(self):
        prs = Presentation()
        add_slide(prs, "Models miss flaws", ["Short."])
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("title-not-sentence", self.codes(report))
        self.assertNotIn("title_min_words", report["config"])

    def test_one_word_label_still_warns(self):
        prs = Presentation()
        add_slide(prs, "Results", ["Short."])
        _rc, report, _ = self.lint(prs)
        self.assertIn("title-not-sentence", self.codes(report, "warning"))

    def test_bare_copula_is_not_a_definition(self):
        terms = self.dir / "terms.txt"
        terms.write_text("RVA\nTool\n")
        cases = {
            "RVA is higher this year.": True,
            "Tool is faster than before.": True,
            "RVA is a number that locates code inside a program.": False,
            "RVA means a position inside a program file.": False,
        }
        for body, undefined in cases.items():
            with self.subTest(body=body):
                prs = Presentation()
                add_slide(prs, "The model reads every file in the project", [body])
                _rc, report, _ = self.lint(prs, "--jargon", str(terms))
                found = any(
                    f["code"] == "jargon-undefined" and "RVA" in f["message"]
                    for f in report["findings"]
                ) or (
                    "Tool is" in body
                    and any(
                        f["code"] == "jargon-undefined" and "Tool" in f["message"]
                        for f in report["findings"]
                    )
                )
                self.assertEqual(found, undefined)

    def test_emoji_definition_is_tight(self):
        def codes_for(text):
            prs = Presentation()
            add_slide(prs, "The model reads every file in the project", [text])
            _rc, report, _ = self.lint(prs)
            return self.codes(report, "error")

        self.assertIn("emoji", codes_for("Done " + chr(0x1F680)))
        self.assertIn("emoji", codes_for("Flag " + chr(0x1F1FA) + chr(0x1F1F8)))
        self.assertIn("emoji", codes_for("Star " + chr(0x2B50) + chr(0xFE0F)))
        self.assertNotIn(
            "emoji", codes_for("Checked " + chr(0x2713) + " and " + chr(0x2605))
        )

    def test_every_numeric_bound_is_in_config_with_a_source(self):
        _rc, report, _ = self.lint(clean_deck())
        for key in (
            "divider_max_words",
            "divider_extra_words",
            "short_sentence_words",
            "short_sentence_min_words",
            "short_sentence_run",
            "single_word_label_min_letters",
            "title_case_min_words",
            "title_colon_min_slides",
            "title_colon_min_hits",
            "bold_lead_min_hits",
            "ai_cluster_window_words",
            "bullet_min_per_slide",
            "bullet_cv_min_slides",
            "bullet_cv_uniform_share",
        ):
            self.assertIn(key, report["config"], key)
            self.assertTrue(report["config"][key]["source"].startswith("proposed"), key)


class TestReviewRoundTwo(LintCase):
    """Regressions from the second independent review."""

    def test_bare_source_label_does_not_borrow_the_next_box(self):
        prs = Presentation()
        slide = add_slide(
            prs,
            "The model reads every file in the project",
            ["It reached 62% accuracy."],
        )
        add_textbox(slide, "Source:", top_in=5.0)
        add_textbox(slide, "Scope: pilot only", top_in=5.6)
        _rc, report, _ = self.lint(prs)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_source_with_text_on_the_same_line_still_passes(self):
        prs = Presentation()
        slide = add_slide(
            prs,
            "The model reads every file in the project",
            ["It reached 62% accuracy."],
        )
        add_textbox(slide, "Source: benchmark run 14", top_in=5.0)
        add_textbox(slide, "Scope: pilot only", top_in=5.6)
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("source-line-missing", self.codes(report))

    def test_page_number_box_in_footer_geometry_is_chrome(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_page_number_box(slide, "1")
        _rc, report, _ = self.lint(prs)
        self.assertEqual(report["slides"][0]["words"], 8 + 1)
        self.assertNotIn("source-line-missing", self.codes(report))

    def test_bottom_data_box_equal_to_slide_number_is_content(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_textbox(
            slide, "1", top_in=6.9
        )  # wide box near the bottom, not the footer box
        _rc, report, _ = self.lint(prs)
        self.assertEqual(report["slides"][0]["words"], 8 + 1 + 1)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_footer_sized_box_outside_the_footer_zone_is_content(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_page_number_box(slide, "1", left=0.3, top=0.5)
        _rc, report, _ = self.lint(prs)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_footer_box_with_the_wrong_number_is_content(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_page_number_box(slide, "7")
        _rc, report, _ = self.lint(prs)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_unlabeled_ratio_is_data(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_textbox(slide, "8/10", top_in=3)
        _rc, report, _ = self.lint(prs)
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_prefixed_page_label_is_not_a_claim(self):
        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        add_textbox(slide, "Slide 8 of 10", top_in=3)
        _rc, report, _ = self.lint(prs)
        self.assertNotIn("source-line-missing", self.codes(report))

    def test_mixed_box_keeps_its_text_when_it_holds_a_slide_number_field(self):
        from lxml import etree
        from pptx.oxml.ns import qn

        prs = Presentation()
        slide = add_slide(prs, "The model reads every file in the project", ["Short."])
        box = add_textbox(slide, "It reached 62% " + EM_DASH + " fast. ", top_in=3)
        para = box.text_frame.paragraphs[0]._p
        fld = etree.SubElement(para, qn("a:fld"))
        fld.set("id", "{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}")
        fld.set("type", "slidenum")
        etree.SubElement(fld, qn("a:rPr")).set("lang", "en-US")
        etree.SubElement(fld, qn("a:t")).text = "1"
        rc, report, _ = self.lint(prs)
        self.assertEqual(rc, 1)
        self.assertIn("em-dash", self.codes(report, "error"))
        self.assertIn("source-line-missing", self.codes(report, "warning"))

    def test_title_colon_prefix_bounds_are_config(self):
        _rc, report, _ = self.lint(clean_deck())
        for key in ("title_colon_prefix_min", "title_colon_prefix_max"):
            self.assertIn(key, report["config"], key)
            self.assertTrue(report["config"][key]["source"].startswith("proposed"), key)

    def test_cluster_threshold_is_not_attributed_to_the_cited_work(self):
        _rc, report, _ = self.lint(clean_deck())
        source = report["config"]["ai_cluster_hits"]["source"]
        self.assertTrue(source.startswith("proposed editing heuristic"), source)
        self.assertNotIn("clusters of hits matter more", source)


class TestSharedWordList(unittest.TestCase):
    """The lint ban list must cover the prose skill's banned words."""

    def test_lint_covers_prose_banned_words(self):
        text = PROSE.read_text()
        block = text.split("**Banned words**:")[1].split("- **Throat-clearing**")[0]
        listed = re.findall(r"[a-z][a-z-]+", re.sub(r"\([^)]*\)", "", block))
        listed = [w for w in listed if w not in {"filler", "figurative"}]
        self.assertGreater(len(listed), 15)
        sys.path.insert(0, str(LINT.parent))
        try:
            import lint_deck  # type: ignore
        finally:
            sys.path.pop(0)
        covered = {w.lower() for w in lint_deck.BANNED_WORDS}
        covered |= {w.lower() for w in lint_deck.BANNED_WORDS_SOFT}
        missing = [w for w in listed if w not in covered]
        self.assertEqual(
            missing, [], f"prose banned words absent from lint list: {missing}"
        )


class TestRenderScript(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self._tmp.name)
        self.deck = self.dir / "deck.pptx"
        clean_deck().save(self.deck)

    def tearDown(self):
        self._tmp.cleanup()

    def stub_bin(self, soffice=True, pdftoppm=True):
        bin_dir = self.dir / "bin"
        bin_dir.mkdir(exist_ok=True)
        if soffice:
            self._write_exec(
                bin_dir / "soffice",
                '#!/bin/bash\nout=.\nwhile [ $# -gt 0 ]; do case "$1" in --outdir) out="$2"; shift;; esac; shift; done\n'
                'for f in "$@"; do :; done\nprintf "%%PDF-stub" > "$out/deck.pdf"\n',
            )
        if pdftoppm:
            self._write_exec(
                bin_dir / "pdftoppm",
                '#!/bin/bash\nprefix="${@: -1}"\nfor i in 01 02 03; do printf "png" > "${prefix}-$i.png"; done\n',
            )
        return bin_dir

    @staticmethod
    def _write_exec(path, text):
        path.write_text(text)
        path.chmod(path.stat().st_mode | stat.S_IEXEC)

    def run_render(self, bin_dir, *args, no_soffice=False, cwd=None, umask=None):
        env = {"PATH": f"{bin_dir}:/usr/bin:/bin", "HOME": str(self.dir)}
        if no_soffice:
            # An empty SOFFICE also disables the macOS app-bundle fallback.
            env["SOFFICE"] = ""
        return subprocess.run(
            ["bash", str(RENDER), str(self.deck), *args],
            check=False,
            capture_output=True,
            text=True,
            env=env,
            cwd=cwd or self.dir,
            preexec_fn=(lambda: os.umask(umask)) if umask is not None else None,
        )

    def test_missing_soffice_names_tool_and_install_command(self):
        proc = self.run_render(self.stub_bin(soffice=False), no_soffice=True)
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("soffice", proc.stderr)
        self.assertIn("brew install --cask libreoffice", proc.stderr)

    def test_missing_pdftoppm_names_tool_and_install_command(self):
        proc = self.run_render(self.stub_bin(pdftoppm=False))
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("pdftoppm", proc.stderr)
        self.assertIn("brew install poppler", proc.stderr)

    def test_missing_deck_is_a_clear_error(self):
        env = {"PATH": f"{self.stub_bin()}:/usr/bin:/bin", "HOME": str(self.dir)}
        proc = subprocess.run(
            ["bash", str(RENDER), str(self.dir / "nope.pptx")],
            check=False,
            capture_output=True,
            text=True,
            env=env,
            cwd=self.dir,
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("nope.pptx", proc.stderr)

    def test_renders_one_png_per_slide_into_output_folder(self):
        out = self.dir / "out"
        proc = self.run_render(self.stub_bin(), str(out))
        self.assertEqual(proc.returncode, 0, proc.stderr)
        pngs = sorted(p.name for p in out.glob("*.png"))
        self.assertEqual(pngs, ["slide-01.png", "slide-02.png", "slide-03.png"])
        self.assertIn("slide-01.png", proc.stdout)

    def test_hidden_slides_are_requested_in_the_export(self):
        bin_dir = self.stub_bin()
        log = self.dir / "soffice.args"
        self._write_exec(
            bin_dir / "soffice",
            f'#!/bin/bash\nprintf "%s\\n" "$@" > "{log}"\n'
            'out=.\nwhile [ $# -gt 0 ]; do case "$1" in --outdir) out="$2"; shift;; esac; shift; done\n'
            'printf "%%PDF-stub" > "$out/deck.pdf"\n',
        )
        proc = self.run_render(bin_dir, str(self.dir / "o"))
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertIn("ExportHiddenSlides", log.read_text())

    def test_existing_output_folder_with_files_is_refused_and_untouched(self):
        out = self.dir / "out"
        out.mkdir()
        (out / "slide-01.png").write_text("old")
        (out / "keep.txt").write_text("mine")
        proc = self.run_render(self.stub_bin(), str(out))
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("out", proc.stderr)
        self.assertEqual((out / "slide-01.png").read_text(), "old")
        self.assertEqual((out / "keep.txt").read_text(), "mine")

    def test_empty_existing_output_folder_is_accepted(self):
        out = self.dir / "empty"
        out.mkdir()
        proc = self.run_render(self.stub_bin(), str(out))
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(len(list(out.glob("slide-*.png"))), 3)

    def test_image_that_appears_during_rendering_is_never_overwritten(self):
        bin_dir = self.stub_bin()
        out = self.dir / "race"
        self._write_exec(
            bin_dir / "pdftoppm",
            '#!/bin/bash\nprefix="${@: -1}"\nfor i in 01 02 03; do printf "png" > "${prefix}-$i.png"; done\n'
            f'mkdir -p "{out}"\nprintf "late" > "{out}/slide-01.png"\n',
        )
        proc = self.run_render(bin_dir, str(out))
        self.assertNotEqual(proc.returncode, 0)
        self.assertEqual((out / "slide-01.png").read_text(), "late")
        self.assertEqual(sorted(p.name for p in out.iterdir()), ["slide-01.png"])
        leftovers = [p.name for p in self.dir.iterdir() if p.name.startswith(".")]
        self.assertEqual(leftovers, [])

    def test_successful_render_leaves_no_staging_folder_beside_the_output(self):
        out = self.dir / "clean-out"
        proc = self.run_render(self.stub_bin(), str(out))
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(
            [p.name for p in self.dir.iterdir() if p.name.startswith(".")], []
        )

    def test_published_folder_is_private_for_a_new_destination(self):
        out = self.dir / "private-new"
        proc = self.run_render(self.stub_bin(), str(out), umask=0o022)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(oct(out.stat().st_mode & 0o777), oct(0o700))

    def test_private_existing_destination_is_not_widened(self):
        out = self.dir / "private-existing"
        out.mkdir()
        out.chmod(0o700)
        proc = self.run_render(self.stub_bin(), str(out), umask=0o022)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(len(list(out.glob("slide-*.png"))), 3)
        self.assertEqual(out.stat().st_mode & 0o077, 0, "group or other can reach it")

    def test_staging_folder_is_private_during_rasterization(self):
        bin_dir = self.stub_bin()
        log = self.dir / "stage.mode"
        self._write_exec(
            bin_dir / "pdftoppm",
            '#!/bin/bash\nprefix="${@: -1}"\n'
            f'stat -f %Lp "$(dirname "$prefix")" > "{log}" 2>/dev/null'
            f' || stat -c %a "$(dirname "$prefix")" > "{log}"\n'
            'for i in 01 02 03; do printf "png" > "${prefix}-$i.png"; done\n',
        )
        proc = self.run_render(bin_dir, str(self.dir / "o"), umask=0o022)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(log.read_text().strip(), "700")

    def test_current_directory_destination_is_rejected(self):
        empty = self.dir / "empty-cwd"
        empty.mkdir()
        for form in [".", "./", str(empty)]:
            with self.subTest(form=form):
                proc = self.run_render(self.stub_bin(), form, cwd=empty)
                self.assertEqual(proc.returncode, 2, proc.stderr)
                self.assertIn("dedicated", proc.stderr)
                self.assertEqual(list(empty.iterdir()), [])

    def test_symlink_destination_spellings_are_rejected_without_converting(self):
        bin_dir = self.stub_bin()
        called = self.dir / "converter.called"
        self._write_exec(
            bin_dir / "soffice",
            f'#!/bin/bash\ntouch "{called}"\nexit 1\n',
        )
        target = self.dir / "spelling-target"
        target.mkdir()
        (target / "keep.txt").write_text("mine")
        link = self.dir / "spelling-link"
        link.symlink_to(target)
        before = (target.stat().st_ino, target.stat().st_mode, os.listdir(target))
        for suffix in ["", "/", "/.", "//", "/./", "/././"]:
            with self.subTest(suffix=suffix):
                proc = self.run_render(bin_dir, str(link) + suffix)
                self.assertEqual(proc.returncode, 2, proc.stderr)
                self.assertIn("symbolic link", proc.stderr)
                self.assertFalse(called.exists(), "converter was invoked")
                after = (
                    target.stat().st_ino,
                    target.stat().st_mode,
                    os.listdir(target),
                )
                self.assertEqual(after, before)
                self.assertEqual((target / "keep.txt").read_text(), "mine")
                self.assertTrue(link.is_symlink())

    def test_normal_directory_with_trailing_slash_still_publishes(self):
        for suffix in ["/", "/."]:
            with self.subTest(suffix=suffix):
                out = self.dir / ("slash" + str(len(suffix)))
                proc = self.run_render(self.stub_bin(), str(out) + suffix)
                self.assertEqual(proc.returncode, 0, proc.stderr)
                self.assertEqual(len(list(out.glob("slide-*.png"))), 3)

    def test_symlink_destination_is_rejected(self):
        target = self.dir / "real-empty"
        target.mkdir()
        link = self.dir / "link-out"
        link.symlink_to(target)
        proc = self.run_render(self.stub_bin(), str(link))
        self.assertEqual(proc.returncode, 2, proc.stderr)
        self.assertIn("dedicated", proc.stderr)
        self.assertEqual(list(target.iterdir()), [])

    def test_failed_rasterize_leaves_no_partial_output(self):
        bin_dir = self.stub_bin()
        self._write_exec(
            bin_dir / "pdftoppm",
            '#!/bin/bash\nprefix="${@: -1}"\nprintf "png" > "${prefix}-01.png"\nexit 1\n',
        )
        out = self.dir / "partial"
        proc = self.run_render(bin_dir, str(out))
        self.assertNotEqual(proc.returncode, 0)
        leftovers = list(out.glob("*")) if out.exists() else []
        self.assertEqual(leftovers, [])

    def test_failed_conversion_leaves_no_output_folder_content(self):
        bin_dir = self.stub_bin()
        self._write_exec(bin_dir / "soffice", "#!/bin/bash\nexit 1\n")
        out = self.dir / "noconv"
        proc = self.run_render(bin_dir, str(out))
        self.assertNotEqual(proc.returncode, 0)
        leftovers = list(out.glob("*")) if out.exists() else []
        self.assertEqual(leftovers, [])

    @unittest.skipUnless(HAVE_RENDER_TOOLS, "soffice and pdftoppm not installed")
    def test_real_render_keeps_hidden_slides_in_order(self):
        prs = clean_deck()
        prs.slides[2]._element.set("show", "0")
        hidden = self.dir / "hidden.pptx"
        prs.save(hidden)
        out = self.dir / "hidden-out"
        proc = subprocess.run(
            ["bash", str(RENDER), str(hidden), str(out)],
            check=False,
            capture_output=True,
            text=True,
            cwd=self.dir,
            timeout=240,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(len(list(out.glob("slide-*.png"))), 6)

    @unittest.skipUnless(HAVE_RENDER_TOOLS, "soffice and pdftoppm not installed")
    def test_real_render_smoke(self):
        out = self.dir / "real"
        proc = subprocess.run(
            ["bash", str(RENDER), str(self.deck), str(out)],
            check=False,
            capture_output=True,
            text=True,
            cwd=self.dir,
            timeout=240,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(len(list(out.glob("slide-*.png"))), 6)


if __name__ == "__main__":
    unittest.main(verbosity=1)
