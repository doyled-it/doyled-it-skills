#!/usr/bin/env python3
"""Lint a .pptx deck for the rules in the presentation-superpowers skills.

Usage:
    uv run --with python-pptx python lint_deck.py deck.pptx \
        [--main-slides N] [--format read-ahead|projected|both] \
        [--jargon terms.txt] [--allow-term WORD ...] [--json]

Exit status: 0 when there are no errors (warnings never fail), 1 when at
least one error is found, 2 when the deck cannot be read or the arguments
are wrong.

Main versus appendix: slides after a divider slide whose title is
"Appendix" or "Backup" (optionally followed by up to two more words, no
colon, and almost no other text) are appendix slides. Without a divider,
every slide is a main slide.

Word counts cover the title plus every visible text frame, including table
cells and grouped shapes. They skip slide-number boxes and chart internals.
Speaker notes are checked for tells but not counted.

Limits, stated plainly: the checks read text and explicit run formatting
only. Font sizes inherited from the theme are not resolved, so the font
check sees only sizes set on a run. The sentence-title check is a verb
lexicon heuristic. Cadence warnings use text patterns and label geometry.
The jargon check is a proximity heuristic (see
`defined_near`). None of this replaces looking at the rendered slides.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import statistics
import sys
from collections import Counter
from pathlib import Path

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE, PP_PLACEHOLDER
from pptx.oxml.ns import qn

# --------------------------------------------------------------------------
# Config: every threshold, with its source or the label "proposed".
# Evidence is thin for almost all of these (research notes, presentation
# design 2.5 and 6.2: no evidence-backed words-per-slide number exists).
# Tune on real decks and keep the source field honest.
# --------------------------------------------------------------------------
CONFIG = {
    "main_words_max": {
        "value": {"projected": 40, "both": 60, "read-ahead": 80},
        "source": (
            "proposed: no evidence-backed word count exists; projected follows "
            "Alley's headline plus one visual, read-ahead allows self-contained "
            "slides (Tufte side of the density disagreement)"
        ),
    },
    "appendix_words_max": {
        "value": {"projected": 80, "both": 120, "read-ahead": 160},
        "source": "proposed: appendix is reference material, so higher than main",
    },
    "title_max_words": {
        "value": 12,
        "source": "proposed: the designing-slides target for one-clause titles",
    },
    "short_sentence_words": {
        "value": 8,
        "source": "proposed: inspect sentences below this length for choppy runs",
    },
    "short_sentence_min_words": {
        "value": 3,
        "source": "proposed: short pointer labels and appendix IDs break a prose run",
    },
    "short_sentence_run": {
        "value": 3,
        "source": "proposed: minimum consecutive short sentences worth reviewing",
    },
    "single_word_label_min_letters": {
        "value": 5,
        "source": "proposed: avoid flagging short acronyms above titles",
    },
    "min_font_pt": {
        "value": 10,
        "source": "pptx skill caption floor (10 pt); no peer-reviewed size evidence",
    },
    "body_font_pt": {
        "value": 14,
        "source": "pptx skill body floor (14 pt); Alley suggests about 18 pt (unverified)",
    },
    "title_colon_share_max": {
        "value": 0.25,
        "source": "2Slides (vendor blog, practitioner): uniform 'Title: Subtitle' titles; threshold proposed",
    },
    "title_case_share_min": {
        "value": 0.7,
        "source": "Wikipedia (Signs of AI writing, title case in headings); threshold proposed",
    },
    "bold_lead_share_max": {
        "value": 0.30,
        "source": "Wikipedia (bold-label lists); applied to decks by practitioner judgment, threshold proposed",
    },
    "bullet_uniform_min_slides": {
        "value": 4,
        "source": "2Slides (vendor blog, practitioner): uniform bullet counts; minimum slides proposed",
    },
    "bullet_uniform_counts": {
        "value": [3, 4],
        "source": "2Slides (vendor blog, practitioner): 3 to 4 bullets per slide is the tell",
    },
    "bullet_same_count_share": {
        "value": 0.5,
        "source": "2Slides (vendor blog, practitioner); share threshold proposed",
    },
    "bullet_length_cv_min": {
        "value": 0.2,
        "source": "2Slides (vendor blog, practitioner): uniform bullet length; CV threshold proposed",
    },
    "ai_cluster_hits": {
        "value": 3,
        "source": "proposed editing heuristic. Russell et al. report vocabulary cues in prose. The deck threshold is a local convention.",
    },
    "number_slide_min_numbers": {
        "value": 1,
        "source": (
            "proposed: one numeric claim is enough to need a source line; source "
            "lines, slide numbers, dates and page labels are not counted"
        ),
    },
    "divider_max_words": {
        "value": 10,
        "source": "proposed: a divider slide carries almost no text beyond its title",
    },
    "divider_extra_words": {
        "value": 2,
        "source": "proposed: words allowed after 'Appendix' or 'Backup' in a divider title",
    },
    "page_number_min_left_fraction": {
        "value": 0.85,
        "source": (
            "proposed: a static page-number box starts at least this far right "
            "(measured on one real deck: 91.5 percent)"
        ),
    },
    "page_number_min_top_fraction": {
        "value": 0.90,
        "source": (
            "proposed: a static page-number box starts at least this far down "
            "(measured on one real deck: 93.3 percent)"
        ),
    },
    "page_number_max_width_fraction": {
        "value": 0.08,
        "source": (
            "proposed: a static page-number box is at most this wide "
            "(measured on one real deck: 3.7 percent)"
        ),
    },
    "page_number_max_height_fraction": {
        "value": 0.06,
        "source": (
            "proposed: a static page-number box is at most this tall "
            "(measured on one real deck: 2.7 percent at most)"
        ),
    },
    "title_colon_prefix_min": {
        "value": 3,
        "source": "proposed: shortest text before the colon in a 'Title: Subtitle' title",
    },
    "title_colon_prefix_max": {
        "value": 40,
        "source": "proposed: longest text before the colon in a 'Title: Subtitle' title",
    },
    "title_case_min_words": {
        "value": 4,
        "source": "proposed: smallest sample of non-initial words for a title-case call",
    },
    "title_colon_min_slides": {
        "value": 4,
        "source": "proposed: fewest content slides before the title-colon share is judged",
    },
    "title_colon_min_hits": {
        "value": 2,
        "source": "proposed: fewest 'Title: Subtitle' titles before the share is judged",
    },
    "bold_lead_min_hits": {
        "value": 3,
        "source": "proposed: fewest bold lead-ins before the share is judged",
    },
    "ai_cluster_window_words": {
        "value": 500,
        "source": "proposed: words per block over which the cluster threshold scales (Wikipedia and Russell et al. give no number)",
    },
    "bullet_min_per_slide": {
        "value": 2,
        "source": "proposed: fewest bullets for a slide to count as a bullet slide",
    },
    "bullet_cv_min_bullets": {
        "value": 3,
        "source": "proposed: fewest bullets on a slide before its length spread is measured",
    },
    "bullet_cv_min_slides": {
        "value": 3,
        "source": "proposed: fewest measurable slides before bullet-length uniformity is judged",
    },
    "bullet_cv_uniform_share": {
        "value": 0.5,
        "source": "proposed: share of measurable slides that must be uniform to warn",
    },
    "jargon_window_chars": {
        "value": 80,
        "source": "proposed: how far after a term a definition cue may start",
    },
}

# --------------------------------------------------------------------------
# Word and phrase lists. BANNED_WORDS mirrors the banned-words bullet in the
# writing-human-prose skill (nonfiction-superpowers), which a test keeps in
# sync. Figurative-only words sit in the soft list because they have honest
# literal uses. Scoring words are weak alone and count as a cluster.
# --------------------------------------------------------------------------
BANNED_WORDS = [
    "delve", "foster", "leverage", "utilize", "facilitate", "empower",
    "robust", "cutting-edge", "tapestry", "realm", "beacon", "multifaceted",
    "meticulous", "paramount", "transformative", "elevate", "embark",
    "harness", "ever-evolving", "testament", "pivotal", "resonate",
]  # fmt: skip
BANNED_WORDS_SOFT = ["landscape", "navigate"]

# Deck vendor vocabulary (2Slides names leverage, synergy, paradigm; the rest
# is practitioner folklore with no study behind it).
DECK_VERBS = ["synergy", "paradigm", "seamless", "streamline", "game-changing"]

# Kobak et al. 2025 (excess vocabulary in 15M abstracts), Russell et al. 2025
# (expert annotators), Wikipedia "Signs of AI writing" era lists. The mid-2026
# additions on that page are low confidence and are deliberately not linted.
SCORING_WORDS = [
    "crucial", "enduring", "garner", "boast", "bolster", "showcase",
    "underscore", "intricate", "intricacy", "interplay", "vibrant",
    "highlighting", "emphasizing", "fostering", "enhance", "enhancement",
    "cultivating", "encompassing", "ensuring", "valuable insights",
    "align with",
]  # fmt: skip

# (code, severity, regex, message). Sources are Wikipedia "Signs of AI
# writing" unless noted.
PHRASE_PATTERNS = [
    ("chatbot-residue", "error",
     r"certainly!|of course!|i hope this helps|let me know|you'?re absolutely right|would you like",
     "chatbot residue ('{hit}')"),
    ("opener-cliche", "error",
     r"in today'?s (?:fast-paced|digital|ever-changing)",
     "generic opener ('{hit}')"),
    ("negative-parallelism", "warning",
     (r"\bnot (?:just|only|merely)\b.{0,60}?\b(?:but|it'?s|it is)\b"
     r"|\bno \w+, no \w+, (?:just|only)\b"
     r"|\b(?:it'?s|it is|this is) not\b.{0,40}?[,;]\s*(?:it'?s|it is|but)\b"),
     "negative parallelism ('{hit}')"),
    ("trailing-ing-clause", "warning",
     (r",\s+(?:highlighting|underscoring|emphasizing|reflecting|symbolizing|ensuring"
     r"|contributing to|fostering|cultivating|showcasing|encompassing)\b"),
     "trailing -ing significance clause ('{hit}')"),
    ("fake-copula", "warning",
     r"\b(?:serves|stands|functions|operates|acts) as\b|\brepresents a\b",
     "fake-strong copula ('{hit}'); use 'is'"),
    ("vague-association", "warning",
     r"\b(?:in connection with|in association with|particularly associated)\b",
     "vague connection language ('{hit}')"),
    ("puffery", "warning",
     (r"\b(?:is a testament|plays a (?:vital|key|pivotal|crucial) role|marks a (?:pivotal|key)"
     r"|turning point|evolving landscape|indelible)\b"),
     "importance puffery ('{hit}')"),
    ("hedge-disclaimer", "warning",
     (r"\b(?:it'?s important to note|not (?:publicly|widely) (?:available|documented)"
     r"|based on available information)\b"),
     "hedging disclaimer ('{hit}')"),
    ("summary-closer", "warning",
     (r"\b(?:in summary|in conclusion|despite these challenges|future outlook)\b"
     r"|(?:^|[.!?]\s+)overall,"),
     "summary closer ('{hit}')"),
]  # fmt: skip

CLOSER_TITLE = re.compile(
    r"^\s*(?:thank you|thanks|questions|any questions|q\s*&\s*a)\W*$", re.IGNORECASE
)
GENERIC_TITLE = re.compile(
    r"^\s*(?:key takeaways?|conclusions?|summary|in summary|overview|agenda)\W*$",
    re.IGNORECASE,
)
DIVIDER_START = re.compile(r"^(?:appendix|backup)\b", re.IGNORECASE)
EM_DASH = re.compile("\u2014|(?<=\\s)\u2013(?=\\s)|(?<=\\s)--(?=\\s)")
# Emoji only: pictographs in the emoji blocks, regional-indicator flag pairs, any
# character forced to emoji presentation (U+FE0F), and a few common standalone
# emoji. Plain symbols such as a monochrome check mark or star are left to the
# visual review.
EMOJI = re.compile(
    "[\U0001f300-\U0001f64f\U0001f680-\U0001f6ff\U0001f900-\U0001f9ff"
    "\U0001fa70-\U0001faff]"
    "|[\U0001f1e6-\U0001f1ff]{2}"
    "|\\S\ufe0f"
    "|[\u2705\u274c\u274e\u2728\u2b50\u2b55\u26a1\u2757\u2753]"
)
# A source line starts a line, says "Source:" and names something after it.
# Horizontal whitespace only after the colon, so a bare label cannot borrow the
# next line or box as its source text.
SOURCE_LINE = re.compile(
    r"^[ \t]*sources?[ \t]*:[ \t]*\S", re.IGNORECASE | re.MULTILINE
)
NUMBER_TOKEN = re.compile(
    r"^\W*\$?\d[\d,.]*(?:/\d[\d,.]*)?(?:%|x|k|m)?\W*$", re.IGNORECASE
)
NOT_A_CLAIM_LINE = re.compile(
    r"^\s*(?:sources?\s*:.*"
    r"|(?:slide|page)\s*\d+(?:\s*(?:of|/)\s*\d+)?"
    r"|\d{4}-\d{2}-\d{2})\s*$",
    re.IGNORECASE,
)
SMALL_WORDS = {
    "a", "an", "the", "of", "in", "on", "to", "for", "and", "or", "but", "with",
    "from", "by", "at", "vs", "as", "is", "are",
}  # fmt: skip

IRREGULAR_VERBS = {
    "is", "are", "was", "were", "be", "been", "being", "has", "have", "had", "do",
    "does", "did", "can", "cannot", "could", "will", "would", "should", "must",
    "may", "might", "shall", "says", "said", "got", "made", "took", "gave", "went",
    "came", "ran", "saw", "held", "left", "lost", "led", "fell", "rose", "grew",
    "became", "began", "broke", "brought", "built", "found", "kept", "knew",
    "paid", "put", "read", "sent", "set", "spent", "stood", "told", "won", "wrote",
}  # fmt: skip
BASE_VERBS = {
    "find", "miss", "reach", "rise", "fall", "show", "drop", "beat", "lose", "cut",
    "cost", "need", "require", "support", "matter", "test", "read", "hide", "recover",
    "wait", "build", "run", "use", "make", "take", "give", "get", "keep", "help",
    "let", "move", "raise", "grow", "improve", "reduce", "increase", "decrease",
    "depend", "fail", "pass", "work", "solve", "explain", "answer", "change", "pay",
    "save", "spend", "deliver", "recommend", "propose", "ask", "decide", "approve",
    "fix", "check", "compare", "measure", "score", "rank", "lead", "follow", "remain",
    "become", "seem", "appear", "produce", "cover", "limit", "break", "bring",
    "expose", "protect", "detect", "identify", "locate", "match", "resist",
    "struggle", "outperform", "trail", "gain", "hold", "leave", "cause", "allow",
    "enable", "prevent", "include", "exclude", "stay", "stop", "start", "begin",
    "end", "close", "open", "define", "report", "rely", "trust", "learn", "teach",
    "understand", "catch", "flag", "confirm", "clear", "separate", "split", "meet",
    "carry", "go", "come", "see", "know", "think", "mean", "reveal", "predict",
    "expect", "plan", "ship", "launch", "decline", "double", "halve", "outweigh",
    "exceed", "surpass", "lag", "lift", "cap", "bound", "hurt", "risk", "wrap",
    "fit", "set", "put", "list", "map", "count", "add", "remove", "replace",
    "retain", "tie", "link", "feed", "drive", "reflect", "review",
    "rerun", "re-run", "rebuild", "ground", "strengthen", "weaken", "lack", "name",
}  # fmt: skip

PIVOT_WORDS = r"(?:but|so|because|while|yet|though|although|whereas)\b"
COMMA_PIVOT = re.compile(rf",\s*{PIVOT_WORDS}", re.IGNORECASE)
TITLE_REASON = re.compile(r"\bbecause\b", re.IGNORECASE)
FINAL_LIST_TAIL = re.compile(
    rf",\s+(?!\d|{PIVOT_WORDS})"
    r"(?P<middle>[\w'’–-]+(?:\s+[\w'’–-]+)*?)"
    r"(?:,\s*(?:(?P<serial>and|or)\s+)?|\s+(?P<join>and|or)\s+)"
    r"(?P<last>[\w'’–-]+(?:\s+[\w'’–-]+)*)[.!?]?$",
    re.IGNORECASE,
)
INTRODUCTORY_PHRASE = re.compile(
    r"^(?:after|and|as|at|before|by|during|for|from|if|in|on|or|since|that|then|"
    r"through|under|when|which|who|whom|whose|with)\b",
    re.IGNORECASE,
)
SENTENCE_END = re.compile(r"""[.!?]+["'’”)\]]*(?=\s|$)""")
ABBREVIATION = re.compile(
    r"(?<!\w)(?:[A-Z]|Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e|[A-Z](?:\.[A-Z])+)"
    r"\.$"
)


# --------------------------------------------------------------------------
# Deck reading
# --------------------------------------------------------------------------
def iter_shapes(shapes):
    for shape in shapes:
        if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
            yield from iter_shapes(shape.shapes)
        else:
            yield shape


def is_chrome(shape, number: int, slide_width, slide_height) -> bool:
    """Slide number, footer and date boxes are not content.

    Placeholders of those types are chrome. A static digits-only box is chrome
    only when it equals its own slide number and is a small box in the lower-right
    footer zone (the geometry is in CONFIG). Anything else is data, including a
    wide box near the bottom that happens to read like the slide number. A
    slide-number field inside an ordinary shape is dropped by `paragraph_text`,
    not by discarding the shape.
    """
    if shape.is_placeholder:
        kind = shape.placeholder_format.type
        if kind in (
            PP_PLACEHOLDER.SLIDE_NUMBER,
            PP_PLACEHOLDER.FOOTER,
            PP_PLACEHOLDER.DATE,
        ):
            return True
    if not shape.has_text_frame or shape.text_frame.text.strip() != str(number):
        return False
    box = (shape.left, shape.top, shape.width, shape.height)
    if None in box or not slide_width or not slide_height:
        return False
    cfg = CONFIG
    return (
        shape.left >= cfg["page_number_min_left_fraction"]["value"] * slide_width
        and shape.top >= cfg["page_number_min_top_fraction"]["value"] * slide_height
        and shape.width <= cfg["page_number_max_width_fraction"]["value"] * slide_width
        and shape.height
        <= cfg["page_number_max_height_fraction"]["value"] * slide_height
        and shape.left + shape.width <= slide_width
    )


def paragraph_text(paragraph) -> str:
    """Paragraph text without slide-number fields; ordinary text is kept."""
    parts = []
    for child in paragraph._p.content_children:
        tag = child.tag.rsplit("}", 1)[-1]
        if tag == "fld" and child.get("type") == "slidenum":
            continue
        parts.append("\v" if tag == "br" else (child.text or ""))
    return "".join(parts)


def word_list(text: str) -> list[str]:
    return [w for w in text.split() if re.search(r"\w", w)]


def paragraph_is_bullet(paragraph, shape) -> bool:
    ppr = paragraph._p.pPr
    if ppr is not None:
        if ppr.find(qn("a:buNone")) is not None:
            return False
        if (
            ppr.find(qn("a:buChar")) is not None
            or ppr.find(qn("a:buAutoNum")) is not None
        ):
            return True
    if shape.is_placeholder and shape.placeholder_format.type in (
        PP_PLACEHOLDER.BODY,
        PP_PLACEHOLDER.OBJECT,
    ):
        return True
    return paragraph.text.lstrip().startswith(("\u2022", "- ", "* "))


def uppercase_labels(slide, title_shape) -> list[str]:
    """Find likely labels using top-level textbox geometry."""
    if title_shape is None or None in (
        title_shape.left,
        title_shape.top,
        title_shape.width,
    ):
        return []
    labels = []
    for shape in slide.shapes:
        if (
            not shape.has_text_frame
            or None in (shape.left, shape.top, shape.width, shape.height)
            or shape.top >= title_shape.top
            or shape.top + shape.height > title_shape.top
            or shape.left >= title_shape.left + title_shape.width
            or shape.left + shape.width <= title_shape.left
        ):
            continue
        lines = shape.text_frame.text.strip().splitlines()
        if len(lines) != 1:
            continue
        label = lines[0]
        words = re.findall(r"[^\W\d_]+", label)
        if label.isupper() and (
            len(words) > 1
            or (
                words
                and len(words[0]) >= CONFIG["single_word_label_min_letters"]["value"]
            )
        ):
            labels.append(label)
    return labels


def read_slide(slide, number: int, slide_width=None, slide_height=None) -> dict:
    title_shape = slide.shapes.title
    title = None
    if title_shape is not None and title_shape.has_text_frame:
        title = title_shape.text_frame.text.strip() or None

    body_paras = []  # dicts: text, words, bullet, bold_lead
    body_texts = []
    body_frames = []
    font_runs = []  # (pt, in_source_line)
    has_chart = has_table = False

    def take_frame(frame, shape, is_title: bool):
        frame_text = frame.text.strip()
        source_like = frame_text.lower().startswith("source")
        frame_paragraphs = []
        for paragraph in frame.paragraphs:
            text = paragraph_text(paragraph).strip()
            for run in paragraph.runs:
                if run.font.size is not None and run.text.strip():
                    font_runs.append((run.font.size.pt, source_like))
            if is_title or not text:
                continue
            runs = [r for r in paragraph.runs if r.text.strip()]
            bold_lead = bool(
                runs and runs[0].font.bold and ":" in runs[0].text.rstrip()[-2:]
            )
            body_paras.append(
                {
                    "text": text,
                    "words": len(word_list(text)),
                    "bullet": paragraph_is_bullet(paragraph, shape),
                    "bold_lead": bold_lead,
                }
            )
            body_texts.append(text)
            frame_paragraphs.append(text.replace("\v", " "))
        if frame_paragraphs and not source_like:
            body_frames.append(frame_paragraphs)

    for shape in iter_shapes(slide.shapes):
        if getattr(shape, "has_chart", False) and shape.has_chart:
            has_chart = True
        if is_chrome(shape, number, slide_width, slide_height):
            continue
        if getattr(shape, "has_table", False) and shape.has_table:
            has_table = True
            for row in shape.table.rows:
                for cell in row.cells:
                    take_frame(cell.text_frame, shape, False)
            continue
        if shape.has_text_frame:
            take_frame(
                shape.text_frame,
                shape,
                title_shape is not None and shape.shape_id == title_shape.shape_id,
            )

    notes = ""
    if slide.has_notes_slide:
        # The notes body placeholder may be absent in a valid file.
        frame = slide.notes_slide.notes_text_frame
        notes = frame.text.strip() if frame is not None else ""

    visible = ((title + "\n") if title else "") + "\n".join(body_texts)
    return {
        "number": number,
        "title": title,
        "layout": slide.slide_layout.name,
        "visible": visible,
        "body_paragraphs": body_paras,
        "body_frames": body_frames,
        "uppercase_labels": uppercase_labels(slide, title_shape) if title else [],
        "notes": notes,
        "has_notes": bool(notes),
        "words": len(word_list(visible)),
        "font_runs": font_runs,
        "has_chart": has_chart,
        "has_table": has_table,
    }


def classify(slides: list[dict]) -> None:
    """Set each slide's section: main, divider or appendix."""
    in_appendix = False
    for slide in slides:
        title = (slide["title"] or "").strip().rstrip(".")
        is_divider = bool(
            title
            and ":" not in title
            and DIVIDER_START.match(title)
            and len(word_list(title)) <= 1 + CONFIG["divider_extra_words"]["value"]
            and slide["words"] <= CONFIG["divider_max_words"]["value"]
        )
        if is_divider:
            slide["section"] = "divider"
            in_appendix = True
        else:
            slide["section"] = "appendix" if in_appendix else "main"


# --------------------------------------------------------------------------
# Checks
# --------------------------------------------------------------------------
class Findings:
    def __init__(self):
        self.items: list[dict] = []

    def add(self, slide, code, severity, message, fix=""):
        self.items.append(
            {
                "slide": slide,
                "code": code,
                "severity": severity,
                "message": message,
                "fix": fix,
            }
        )


def has_verb(words: list[str]) -> bool:
    for raw in words:
        word = re.sub(r"[^\w'-]", "", raw.lower())
        if not word:
            continue
        if word in IRREGULAR_VERBS or word in BASE_VERBS:
            return True
        candidates = []
        if word.endswith("ies"):
            candidates.append(word[:-3] + "y")
        for suffix in ("es", "s", "ed", "d"):
            if word.endswith(suffix) and len(word) > len(suffix) + 2:
                candidates.append(word[: -len(suffix)])
        if any(c in BASE_VERBS for c in candidates):
            return True
    return False


def looks_like_sentence(title: str) -> bool:
    return has_verb(word_list(title))


def is_title_case(title: str) -> bool:
    words = [w for w in title.split()[1:] if re.match(r"[A-Za-z]", w)]
    words = [w for w in words if w.lower() not in SMALL_WORDS and not w.isupper()]
    if len(words) < CONFIG["title_case_min_words"]["value"]:
        return False
    capped = sum(1 for w in words if w[0].isupper())
    return capped / len(words) >= CONFIG["title_case_share_min"]["value"]


def word_pattern(word: str) -> str:
    """Regex for a listed word and its common inflections."""
    if " " in word or "-" in word:
        return (
            r"\b"
            + r"[\s-]+".join(re.escape(p) for p in re.split(r"[\s-]+", word))
            + r"\b"
        )
    if word.endswith("e"):
        return r"\b" + re.escape(word[:-1]) + r"(?:e|es|ed|ing|ely|ly)\b"
    if word.endswith("y"):
        return r"\b" + re.escape(word[:-1]) + r"(?:y|ies|ied|ying)\b"
    return r"\b" + re.escape(word) + r"(?:s|es|ed|ing|ly)?\b"


def word_hits(text: str, words: list[str], allowed: set[str]) -> list[tuple[str, str]]:
    hits = []
    for word in words:
        if word in allowed:
            continue
        for match in re.finditer(word_pattern(word), text, re.IGNORECASE):
            if match.group(0).lower() in allowed:
                continue
            hits.append((word, match.group(0)))
    return hits


def norm(text: str) -> str:
    return text.replace("\u2019", "'").replace("\u2018", "'")


def check_text_tells(slide, source, text, allowed, out: Findings, errors_only=False):
    """Dash, emoji, phrase and vocabulary checks on one block of text."""
    n = slide["number"]
    where = f"{source} of slide {n}" if source != "visible text" else f"slide {n}"
    text = norm(text)
    for match in EM_DASH.finditer(text):
        out.add(
            n, "em-dash", "error",
            f"dash used as punctuation in {source} ('{match.group(0).strip()}')",
            "Replace with a comma, colon, parentheses or a new sentence.",
        )  # fmt: skip
    for match in EMOJI.finditer(text):
        out.add(
            n, "emoji", "error", f"emoji in {source}",
            "Remove it; use a real icon from the template if one is needed.",
        )  # fmt: skip
    for code, severity, pattern, message in PHRASE_PATTERNS:
        for match in re.finditer(pattern, text, re.IGNORECASE | re.MULTILINE):
            out.add(
                n, code, severity,
                f"{message.format(hit=match.group(0).strip())} in {source}",
                "Rewrite in plain words; see ai-tells-slides.md.",
            )  # fmt: skip
    for word, matched in word_hits(text, BANNED_WORDS + DECK_VERBS, allowed):
        out.add(
            n, "ai-banned-word", "error",
            f"banned word '{matched}' in {source}",
            f"Use a plain word for '{word}'. If it has a literal technical sense here, "
            "pass --allow-term.",
        )  # fmt: skip
    for word, matched in word_hits(text, BANNED_WORDS_SOFT, allowed):
        out.add(
            n, "ai-vocabulary", "warning",
            f"figurative-use word '{matched}' in {source}",
            "Keep only if literal; otherwise use a plain word.",
        )  # fmt: skip
    scoring = word_hits(text, SCORING_WORDS, allowed)
    starts = re.findall(r"(?:^|[.!?]\s+)(additionally)\b", text, re.IGNORECASE)
    scoring += [("additionally", "Additionally")] * len(starts)
    if scoring:
        words = len(word_list(text))
        needed = max(
            CONFIG["ai_cluster_hits"]["value"],
            math.ceil(
                CONFIG["ai_cluster_hits"]["value"]
                * words
                / CONFIG["ai_cluster_window_words"]["value"]
            ),
        )
        listing = ", ".join(sorted({m.lower() for _, m in scoring}))
        if len(scoring) >= needed:
            out.add(
                n, "ai-vocabulary-cluster", "error",
                f"{len(scoring)} AI-vocabulary hits in {where} ({listing})",
                "Rewrite the sentences in plain words; clusters are the signal.",
            )  # fmt: skip
        else:
            out.add(
                n, "ai-vocabulary", "warning",
                f"AI-vocabulary word in {where} ({listing})",
                "Prefer the plain word.",
            )  # fmt: skip


def defined_near(text: str, match: re.Match, window: int) -> bool:
    """Heuristic: does the text define the term at this match?

    A term counts as defined when it is followed within `window` characters by
    a definition cue (a verb such as 'means' or 'refers to', 'is' or 'are'
    followed by a, an, the, short for, when, how or what so that a bare
    "RVA is higher" does not count, a parenthetical gloss with letters in it,
    or an appositive opening with a, an, the, i.e., which),
    when it appears in parentheses after at least two words (an expansion such
    as "Common Vulnerabilities and Exposures (CVE)"), or when a phrase such as
    "called X" or "short for X" introduces it. It is a heuristic and will miss
    definitions phrased any other way; it errs toward asking for a definition.
    """
    after = text[match.end() : match.end() + window]
    cue = re.match(
        r"\s*(?:\((?=[^)]*[A-Za-z]{3})[^)]*\)"
        r"|,\s*(?:a|an|the|i\.e\.|which|or|meaning)\b"
        r"|(?:means|stands for|refers to|measures|denotes)\b"
        r"|(?:is|are|was)\s+(?:a|an|the|short for|defined as|called|when|how|what|one)\b)",
        after,
        re.IGNORECASE,
    )
    if cue:
        return True
    before = text[: match.start()]
    in_parens = before.endswith("(") and text[match.end() : match.end() + 1] == ")"
    if in_parens and len(word_list(before[:-1].split("\n")[-1])) >= 2:
        return True
    return bool(
        re.search(
            r"(?:called|known as|short for|stands for)\s+(?:the\s+)?$",
            before,
            re.IGNORECASE,
        )
    )


def load_terms(path: Path) -> list[str]:
    terms = []
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            terms.append(line)
    return terms


def check_jargon(slides, terms, out: Findings):
    window = CONFIG["jargon_window_chars"]["value"]
    for slide in slides:
        if slide["section"] != "main":
            continue
        text = norm(slide["visible"])
        for term in terms:
            pattern = re.compile(
                r"(?<![\w])" + re.escape(norm(term)) + r"(?![\w])", re.IGNORECASE
            )
            matches = list(pattern.finditer(text))
            if matches and not any(defined_near(text, m, window) for m in matches):
                out.add(
                    slide["number"], "jargon-undefined", "error",
                    f"term of art '{term}' appears on main slide {slide['number']} "
                    "with no definition on the slide",
                    "Define it in place in plain words, or replace it with plain words.",
                )  # fmt: skip


def ends_in_list(title: str) -> bool:
    # A prepositional lead-in often has a comma unrelated to a list.
    lead, sep, tail = title.partition(",")
    if sep and INTRODUCTORY_PHRASE.match(lead) and not has_verb(word_list(lead)):
        title = tail
    match = FINAL_LIST_TAIL.search(title)
    if not match:
        return False
    if match["join"] or match["serial"]:
        # A claim can introduce the list inline. Check for a plausible noun
        # at the end of that first item, without treating "costs" as a verb.
        first_item_end = re.search(r"\b([^\W\d_]+)\s*$", title[: match.start()])
        if not first_item_end:
            return False
        word = first_item_end[1].lower()
        if word in SMALL_WORDS or word in IRREGULAR_VERBS:
            return False
        if not word.endswith("s") and has_verb([word]):
            return False
    return all(
        not INTRODUCTORY_PHRASE.match(item) and not has_verb(word_list(item))
        for item in (match["middle"], match["last"])
    )


def has_short_sentence_run(paragraphs) -> bool:
    run = 0
    minimum = CONFIG["short_sentence_min_words"]["value"]
    limit = CONFIG["short_sentence_words"]["value"]
    for paragraph in paragraphs:
        start = 0
        for end in SENTENCE_END.finditer(paragraph):
            if ABBREVIATION.search(paragraph[start : end.end()]):
                continue
            words = len(word_list(paragraph[start : end.start()]))
            start = end.end()
            run = run + 1 if minimum <= words < limit and "?" not in end[0] else 0
            if run >= CONFIG["short_sentence_run"]["value"]:
                return True
        if paragraph[start:].strip():
            run = 0
    return False


def check_sentence_shape(slide, out: Findings):
    n = slide["number"]
    title = slide["title"]
    if title and COMMA_PIVOT.search(title):
        out.add(
            n, "title-comma-pivot", "warning", "title has a comma before a pivot word",
            "State one claim. Put its reason or contrast in the slide body.",
        )  # fmt: skip
    if title and TITLE_REASON.search(title):
        out.add(
            n, "title-reason", "warning", "title contains 'because'",
            "State the claim in the title and give its reason in the body.",
        )  # fmt: skip
    if title and ends_in_list(title):
        out.add(
            n, "title-final-list", "warning", "title appears to end in a list of three",
            "Put the items in the slide body and state the finding in the title.",
        )  # fmt: skip
    for label in slide["uppercase_labels"]:
        out.add(
            n, "label-all-caps", "warning", f"label above the title is all caps: '{label}'",
            "Use sentence case for the topic label.",
        )  # fmt: skip
    for source, blocks in (
        ("body text", slide["body_frames"]),
        ("notes", [slide["notes"].replace("\v", " ").splitlines()]),
    ):
        if any(has_short_sentence_run(block) for block in blocks):
            out.add(
                n, "short-sentence-run", "warning",
                f"run of short sentences in {source}",
                "Read the passage aloud. Join closely related ideas where it improves the flow.",
            )  # fmt: skip


def check_slide(slide, fmt, allowed, out: Findings):
    n = slide["number"]
    section = slide["section"]
    title = slide["title"]
    if not title:
        out.add(
            n, "title-missing", "error", "slide has no title",
            "Give every slide a unique sentence title (screen readers navigate by it).",
        )  # fmt: skip
    if section == "divider":
        # Dividers are exempt from density, notes and sentence checks, but not
        # from the dash, emoji, phrase and vocabulary checks on any text.
        check_text_tells(slide, "visible text", slide["visible"], allowed, out)
        if slide["notes"]:
            check_text_tells(slide, "notes", slide["notes"], allowed, out)
        return

    if title:
        words = word_list(title)
        if len(words) > CONFIG["title_max_words"]["value"]:
            out.add(
                n, "title-too-long", "warning",
                f"title is {len(words)} words (limit {CONFIG['title_max_words']['value']})",
                "Shorten the claim; move detail to the body.",
            )  # fmt: skip
        if title.rstrip().endswith("?"):
            out.add(
                n, "title-question", "warning", "title is a question",
                "State the answer as the title; a question reads as uncertainty.",
            )  # fmt: skip
        if is_title_case(title):
            out.add(
                n, "title-case", "warning", "title is in Title Case",
                "Use sentence case.",
            )  # fmt: skip
        if GENERIC_TITLE.match(title):
            out.add(
                n, "title-generic", "warning", f"generic title '{title}'",
                "Say what the slide concludes.",
            )  # fmt: skip
        if CLOSER_TITLE.match(title):
            out.add(
                n, "closer-slide", "error", f"closer slide '{title}'",
                "Close on the decision or ask, not Thank you or Questions.",
            )  # fmt: skip
        if section == "main" and not looks_like_sentence(title):
            out.add(
                n, "title-not-sentence", "warning",
                f"main-slide title '{title}' has no recognizable verb (heuristic)",
                "Write the takeaway as a sentence with a verb. The check uses a verb "
                "list, so an unusual verb can trip it; confirm by eye.",
            )  # fmt: skip
    elif CLOSER_TITLE.match(slide["visible"].strip()):
        out.add(n, "closer-slide", "error", "closer slide", "Remove it.")

    check_sentence_shape(slide, out)
    ceiling_key = "main_words_max" if section == "main" else "appendix_words_max"
    ceiling = CONFIG[ceiling_key]["value"][fmt]
    if slide["words"] > ceiling:
        code = "words-main" if section == "main" else "words-appendix"
        severity = "error" if section == "main" else "warning"
        out.add(
            n, code, severity,
            f"{slide['words']} words on {'a main' if section == 'main' else 'an appendix'} slide ({fmt} ceiling {ceiling})",
            "Cut to one claim and one piece of evidence; move the rest to the appendix or notes.",
        )  # fmt: skip

    floor = CONFIG["min_font_pt"]["value"]
    body = CONFIG["body_font_pt"]["value"]
    sizes = [pt for pt, _ in slide["font_runs"]]
    small = [pt for pt in sizes if pt < floor]
    if small:
        out.add(
            n, "font-too-small", "error",
            f"{len(small)} text run(s) below {floor} pt (smallest {min(small):g} pt)",
            f"Raise to at least {floor} pt, or cut the text.",
        )  # fmt: skip
    if section == "main":
        below = [pt for pt, src in slide["font_runs"] if floor <= pt < body and not src]
        if below:
            out.add(
                n, "font-below-body-floor", "warning",
                f"{len(below)} text run(s) below {body} pt on a main slide "
                f"(smallest {min(below):g} pt)",
                f"Raise body text to {body} pt or more, or cut it.",
            )  # fmt: skip
        if not slide["has_notes"]:
            severity = "error" if fmt in ("projected", "both") else "warning"
            out.add(
                n, "notes-missing", severity, "main slide has no speaker notes",
                "Add the spoken story, the data source and the exact caveat to the notes.",
            )  # fmt: skip

    claim_lines = [
        line
        for line in slide["visible"].splitlines()
        if not NOT_A_CLAIM_LINE.match(line)
    ]
    numbers = sum(
        1 for line in claim_lines for w in word_list(line) if NUMBER_TOKEN.match(w)
    )
    is_number_slide = (
        slide["has_chart"]
        or slide["has_table"]
        or numbers >= CONFIG["number_slide_min_numbers"]["value"]
    )
    if is_number_slide and not SOURCE_LINE.search(slide["visible"]):
        out.add(
            n, "source-line-missing", "warning",
            "chart, table or number slide has no 'Source:' line",
            "Add a visible 'Source: <named dataset or run>' line.",
        )  # fmt: skip

    check_text_tells(slide, "visible text", slide["visible"], allowed, out)
    if slide["notes"]:
        check_text_tells(slide, "notes", slide["notes"], allowed, out)


def check_adjacent_titles(slides, colon_form, out: Findings):
    previous_opening = previous_form = None
    for slide in slides:
        title = slide["title"] if slide["section"] != "divider" else None
        opening = form = None
        if title:
            if slide["section"] == "main" and not title.endswith("?"):
                words = re.findall(r"[^\W\d_]+", title.lower())
                opening = next((w for w in words if w not in {"a", "an", "the"}), None)
                if opening == "we":
                    opening = None
            if COMMA_PIVOT.search(title):
                form = "comma and pivot"
            elif colon_form.match(title):
                form = "label and colon"
            elif ends_in_list(title):
                form = "final list of three"
        if opening and opening == previous_opening:
            out.add(
                slide["number"], "title-repeated-opening", "warning",
                f"adjacent titles begin with the same word ('{opening}')",
                "Read the titles aloud in order and check whether the repetition helps.",
            )  # fmt: skip
        if form and form == previous_form:
            out.add(
                slide["number"], "title-repeated-template", "warning",
                f"adjacent titles repeat the same pattern ({form})",
                "Use the claim on each slide to choose its wording.",
            )  # fmt: skip
        previous_opening, previous_form = opening, form


def check_deck(slides, args, fmt, out: Findings):
    main = [s for s in slides if s["section"] == "main"]
    if args.main_slides is not None and len(main) != args.main_slides:
        out.add(
            None, "main-count", "error",
            f"{len(main)} main slides, the meeting prescribes {args.main_slides}",
            "Move extra slides behind an 'Appendix' divider, or add the missing slide.",
        )  # fmt: skip

    seen = {}
    for slide in slides:
        if slide["section"] == "divider" or not slide["title"]:
            continue
        key = re.sub(r"\s+", " ", slide["title"].lower()).strip()
        if key in seen:
            out.add(
                slide["number"], "title-duplicate", "error",
                f"title repeats slide {seen[key]}",
                "Give each slide its own claim as the title.",
            )  # fmt: skip
        else:
            seen[key] = slide["number"]

    content = [s for s in slides if s["section"] != "divider" and s["title"]]
    low = CONFIG["title_colon_prefix_min"]["value"]
    high = CONFIG["title_colon_prefix_max"]["value"]
    colon_form = re.compile(rf"^[^:]{{{low},{high}}}:\s+\S")
    check_adjacent_titles(slides, colon_form, out)
    colon = [s for s in content if colon_form.match(s["title"])]
    limit = CONFIG["title_colon_share_max"]["value"]
    if (
        len(content) >= CONFIG["title_colon_min_slides"]["value"]
        and len(colon) >= CONFIG["title_colon_min_hits"]["value"]
        and len(colon) / len(content) > limit
    ):
        out.add(
            None, "title-colon-share", "warning",
            f"{len(colon)} of {len(content)} titles use 'Title: Subtitle' form",
            "Write each title as one sentence claim.",
        )  # fmt: skip

    paras = [
        p for s in slides if s["section"] != "divider" for p in s["body_paragraphs"]
    ]
    bold = [p for p in paras if p["bold_lead"]]
    limit = CONFIG["bold_lead_share_max"]["value"]
    if (
        len(bold) >= CONFIG["bold_lead_min_hits"]["value"]
        and len(bold) / len(paras) > limit
    ):
        out.add(
            None, "bold-lead-in-share", "warning",
            f"{len(bold)} of {len(paras)} body paragraphs open with a bold label and colon",
            "Drop the bold labels; write plain sentences.",
        )  # fmt: skip

    counts = []
    for s in slides:
        if s["section"] == "divider":
            continue
        bullets = [p for p in s["body_paragraphs"] if p["bullet"]]
        if len(bullets) >= CONFIG["bullet_min_per_slide"]["value"]:
            counts.append((len(bullets), [p["words"] for p in bullets]))
    if len(counts) >= CONFIG["bullet_uniform_min_slides"]["value"]:
        tally = Counter(c for c, _ in counts)
        top, hits = tally.most_common(1)[0]
        if (
            top in CONFIG["bullet_uniform_counts"]["value"]
            and hits / len(counts) > CONFIG["bullet_same_count_share"]["value"]
        ):
            out.add(
                None, "bullet-count-uniform", "warning",
                f"{hits} of {len(counts)} bullet slides have exactly {top} bullets",
                "Vary the shape: some slides with no bullets, a chart, or two points.",
            )  # fmt: skip
    cv_slides = []
    for _, lengths in counts:
        if len(lengths) >= CONFIG["bullet_cv_min_bullets"]["value"]:
            mean = statistics.fmean(lengths)
            cv = statistics.pstdev(lengths) / mean if mean else 0
            cv_slides.append(cv)
    uniform = [cv for cv in cv_slides if cv < CONFIG["bullet_length_cv_min"]["value"]]
    if (
        len(cv_slides) >= CONFIG["bullet_cv_min_slides"]["value"]
        and len(uniform) / len(cv_slides) > CONFIG["bullet_cv_uniform_share"]["value"]
    ):
        out.add(
            None, "bullet-length-uniform", "warning",
            f"{len(uniform)} of {len(cv_slides)} slides have near-identical bullet lengths",
            "Let bullet lengths follow the content.",
        )  # fmt: skip


# --------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------
def build_report(path, fmt, slides, out: Findings) -> dict:
    errors = sum(1 for f in out.items if f["severity"] == "error")
    warnings = sum(1 for f in out.items if f["severity"] == "warning")
    return {
        "file": str(path),
        "format": fmt,
        "main_slides": sum(1 for s in slides if s["section"] == "main"),
        "appendix_slides": sum(1 for s in slides if s["section"] == "appendix"),
        "slides": [
            {
                "number": s["number"],
                "title": s["title"],
                "layout": s["layout"],
                "section": s["section"],
                "words": s["words"],
                "has_notes": s["has_notes"],
            }
            for s in slides
        ],
        "findings": out.items,
        "summary": {"errors": errors, "warnings": warnings},
        "config": CONFIG,
    }


def text_summary(report: dict) -> str:
    lines = []
    for f in report["findings"]:
        where = f"slide {f['slide']}" if f["slide"] else "deck"
        lines.append(f"{f['severity'].upper():7} {where} [{f['code']}] {f['message']}")
        if f["fix"]:
            lines.append(f"        fix: {f['fix']}")
    s = report["summary"]
    lines.append(
        f"{report['file']}: {report['main_slides']} main slides, "
        f"{report['appendix_slides']} appendix slides, format {report['format']}: "
        f"{s['errors']} errors, {s['warnings']} warnings"
    )
    return "\n".join(lines)


def parse_args(argv):
    parser = argparse.ArgumentParser(description="Lint a .pptx deck.")
    parser.add_argument("deck", type=Path)
    parser.add_argument("--main-slides", type=int, metavar="N",
                        help="the number of main slides the meeting prescribes")  # fmt: skip
    parser.add_argument("--format", choices=["read-ahead", "projected", "both"],
                        default="both", help="how the deck is used (default both)")  # fmt: skip
    parser.add_argument("--jargon", type=Path, metavar="FILE",
                        help="terms of art, one per line, '#' comments")  # fmt: skip
    parser.add_argument("--allow-term", action="append", default=[], metavar="WORD",
                        help="accept a listed AI word that has a literal sense here")  # fmt: skip
    parser.add_argument("--json", action="store_true",
                        help="print the full report as JSON; the summary goes to stderr")  # fmt: skip
    return parser.parse_args(argv)


def main(argv=None) -> int:
    args = parse_args(argv)
    try:
        prs = Presentation(str(args.deck))
        slides = [
            read_slide(s, i, prs.slide_width, prs.slide_height)
            for i, s in enumerate(prs.slides, 1)
        ]
        terms = load_terms(args.jargon) if args.jargon else []
    except Exception as exc:  # noqa: BLE001  any unreadable deck or terms file
        print(f"lint_deck: cannot read {args.deck}: {exc}", file=sys.stderr)
        return 2

    classify(slides)
    allowed = {t.lower() for t in args.allow_term}
    out = Findings()
    for slide in slides:
        check_slide(slide, args.format, allowed, out)
    check_deck(slides, args, args.format, out)
    check_jargon(slides, terms, out)
    out.items.sort(key=lambda f: (f["slide"] or 0, f["severity"] != "error", f["code"]))

    report = build_report(args.deck, args.format, slides, out)
    if args.json:
        print(json.dumps(report, indent=2))
        print(text_summary(report), file=sys.stderr)
    else:
        print(text_summary(report))
    return 1 if report["summary"]["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
