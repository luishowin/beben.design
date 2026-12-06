#!/usr/bin/env python3
"""
Voice checker for the 2027 site.

Studio copy uses "we" for Beben and "I" for Luis personally. Legal copy
names the party, and Sprite keeps her own voice. Reads only; never writes.

    python3 scripts/check_voice.py           # report, exit 1 if anything fails
    python3 scripts/check_voice.py --all     # also list allowed first person

What counts as visitor-facing text here: rendered text nodes, the meta
description and its og/twitter twins, and JSON-LD string values. Script and
style bodies are skipped, so JS variable names and CSS comments cannot trip a
rule.

Zones. Each page is assigned one, and the zone decides how first person is
treated:

   studio      2027 voice: "we" for Beben and "I" for Luis personally.
  legal       third person, named. "Beben Design is not liable", never "I" or "we".
  sprite      the mascot speaks as "I" and jokes. Studio "we" still leaks here.

Excluded from every rule, deliberately:

  docs/kemmy-spa-concierge-preview/  a mock client speaking as itself
  docs/redoubt/                      the same, a client prototype
  docs/games/                        a separate sub-app, and its own voice
"""

import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"

STUDIO = "studio"
LEGAL = "legal"

# Zone by path prefix, longest prefix wins.
ZONES = {
    "index.html": STUDIO,
    "services/": STUDIO,
    "new-home/": STUDIO,
    "labs/": STUDIO,
    "about/": STUDIO,
    "journal/": STUDIO,
    "shop/": STUDIO,
    "contact/": STUDIO,
    "systems/": STUDIO,
    "developers/": STUDIO,
    "404.html": STUDIO,
    "work/": STUDIO,
    "sprite/": STUDIO,
    "codex/": STUDIO,
    "beben-arcade/": STUDIO,
    "kilimo-pal/": STUDIO,
    "essential-watch/": STUDIO,
    "rev-log/": STUDIO,
    "credits/": STUDIO,
    "terms/": LEGAL,
    "privacy/": LEGAL,
}

EXCLUDED = (
    "kemmy-spa-concierge-preview/",
    "redoubt/",
    "games/",
)

# Generated output. Editing these is wasted work; the source is listed so the
# report can point at the file actually worth opening.
GENERATED = {
    "character-counter/index.html": "content/tools.json + content/tools/character-counter/",
    "checksum-verifier/index.html": "content/tools.json + content/tools/checksum-verifier/",
    "contrast-grid/index.html": "content/tools.json + content/tools/contrast-grid/",
    "dither-machine/index.html": "content/tools.json + content/tools/dither-machine/",
    "exif-stripper/index.html": "content/tools.json + content/tools/exif-stripper/",
    "qr-code-generator/index.html": "content/tools.json + content/tools/qr-code-generator/",
    "text-diff/index.html": "content/tools.json + content/tools/text-diff/",
}

PLURAL = re.compile(r"\b(we|we're|we've|we'll|our|ours|us)\b", re.I)
THE_STUDIO = re.compile(r"\bthe studio\b", re.I)
FIRST_SINGULAR = re.compile(r"\bI\b|\bI'm\b|\bI've\b|\bI'll\b")
THE_TEAM = re.compile(r"\bthe team\b", re.I)
PITCH = re.compile(r"no aggressive sales pitch", re.I)

# Section 1.3. "solution" is handled separately: a plain \bsolution\b also
# matches inside "resolution", which produces false positives on the legal and
# Codex pages.
BANNED = [
    "passionate about",
    "pride ourselves",
    "cutting-edge",
    "cutting edge",
    "leverage",
    "seamless",
    "elevate",
    "bespoke",
    "world-class",
    "world class",
    "luxury",
    "contact us today",
]
SOLUTION = re.compile(r"(?<!re)\bsolutions?\b", re.I)

# "Does It Fit?" is a product name, not a rhetorical headline.
HEADING_EXEMPT = {"does it fit?"}

# Page names, which brief v2 fixes in section 2 and 4.3. "How we work" is
# first person, but it is the page's name rather than a sentence about the
# studio, and it appears as link text on selling-zone pages. Renaming it to
# satisfy the pronoun rule would rename a page the brief names twice.
PROPER_NAMES = {"our work"}
NAME_NOISE = re.compile(r"^(read|see|more about)\s+|[\s\u2197\u2190\u2192.:,!?]+$", re.I)


def is_proper_name(flat):
    prev = None
    while prev != flat:
        prev = flat
        flat = NAME_NOISE.sub("", flat).strip()
    return flat.lower() in PROPER_NAMES

SKIP_TAGS = {"script", "style"}
META_NAMES = {"description", "og:description", "twitter:description"}


class Text(HTMLParser):
    """Collects visitor-facing text with the line it appeared on."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.chunks = []          # (line, text)
        self.headings = []        # (line, text)
        self._skip = 0
        self._heading = None
        self._ld = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in SKIP_TAGS:
            # JSON-LD is data, but its strings are visitor-facing via search.
            if tag == "script" and a.get("type") == "application/ld+json":
                self._ld = self.getpos()[0]
            else:
                self._skip += 1
        elif tag == "meta":
            key = a.get("name") or a.get("property")
            if key in META_NAMES and a.get("content"):
                self.chunks.append((self.getpos()[0], a["content"]))
        elif re.fullmatch(r"h[1-6]", tag):
            self._heading = [self.getpos()[0], ""]

    def handle_endtag(self, tag):
        if tag in SKIP_TAGS:
            if self._ld is not None:
                self._ld = None
            elif self._skip:
                self._skip -= 1
        elif re.fullmatch(r"h[1-6]", tag) and self._heading:
            line, text = self._heading
            text = " ".join(text.split())
            if text:
                self.headings.append((line, text))
            self._heading = None

    def handle_data(self, data):
        line = self.getpos()[0]
        if self._ld is not None:
            # Pull the string values out of the JSON-LD blob.
            for m in re.finditer(r'"(?:description|name|headline)"\s*:\s*"([^"]+)"', data):
                self.chunks.append((line + data[: m.start()].count("\n"), m.group(1)))
            return
        if self._skip:
            return
        if data.strip():
            self.chunks.append((line, data))
        if self._heading is not None:
            self._heading[1] += data


def zone_for(rel):
    best, zone = -1, None
    for prefix, z in ZONES.items():
        if rel.startswith(prefix) and len(prefix) > best:
            best, zone = len(prefix), z
    return zone


def check_html(path, show_allowed):
    rel = str(path.relative_to(DOCS))
    if any(rel.startswith(x) for x in EXCLUDED):
        return [], []

    zone = zone_for(rel)
    if zone is None:
        return [], []

    parser = Text()
    parser.feed(path.read_text(encoding="utf-8"))

    fails, notes = [], []
    where = f"docs/{rel}"
    origin = GENERATED.get(rel)

    for line, text in parser.chunks:
        flat = " ".join(text.split())
        if not flat:
            continue

        if zone == LEGAL:
            if (FIRST_SINGULAR.search(flat) or PLURAL.search(flat)) and not is_proper_name(flat):
                fails.append((where, line, "first person in legal zone (name the party)", flat))

        if THE_TEAM.search(flat):
            fails.append((where, line, "asserts a team that does not exist", flat))

        if PITCH.search(flat) and not rel.startswith("contact/"):
            fails.append((where, line, "the sales-pitch line belongs on Contact only", flat))

        low = flat.lower()
        for word in BANNED:
            if word in low and low != "quality is not a luxury.":
                fails.append((where, line, f"banned: {word}", flat))
        if SOLUTION.search(flat) and "problem, not the solution" not in low:
            fails.append((where, line, "banned: solution", flat))
        if re.search(r"\w!", flat):
            fails.append((where, line, "exclamation mark", flat))

    for line, text in parser.headings:
        if zone == LEGAL and text.rstrip().endswith("?") and text.strip().lower() not in HEADING_EXEMPT:
            fails.append((where, line, "rhetorical-question headline", text))

    if origin and fails:
        fails = [(f"{f[0]}  [generated, edit {origin}]", *f[1:]) for f in fails]
    return fails, notes


STRING = re.compile(r"""(['"`])((?:(?!\1)[^\\]|\\.)*)\1""")


def js_strings(text):
    """String literals from JS that plausibly hold visitor-facing copy.

    Identifiers, selectors, class lists and locale tags are not copy. Four
    words is the cheapest filter that keeps sentences and drops
    "form-status form-status--error" and "en-US", the latter of which
    otherwise trips \bus\b on its uppercase half.
    """
    for n, line in enumerate(text.splitlines(), 1):
        stripped = line.strip()
        if stripped.startswith("//") or stripped.startswith("*"):
            continue
        for m in STRING.finditer(line):
            s = m.group(2)
            if len(s.split()) >= 4:
                yield n, s


def check_sprite(show_allowed):
    """sprite.js keeps its jokes. Studio 'we' and team claims are still wrong."""
    path = ROOT / "docs" / "assets" / "JS" / "sprite.js"
    fails = []
    for n, s in js_strings(path.read_text(encoding="utf-8")):
        if THE_TEAM.search(s):
            fails.append(("docs/assets/JS/sprite.js", n, "asserts a team that does not exist", s))
        elif PLURAL.search(s):
            fails.append(("docs/assets/JS/sprite.js", n, "studio plural in sprite", s))
        elif THE_STUDIO.search(s):
            fails.append(("docs/assets/JS/sprite.js", n, "uses 'the studio' instead of I", s))
    return fails


def main():
    show_allowed = "--all" in sys.argv
    all_fails, all_notes = [], []

    for path in sorted(DOCS.rglob("*.html")):
        f, n = check_html(path, show_allowed)
        all_fails += f
        all_notes += n
    all_fails += check_sprite(show_allowed)

    for where, line, why, text in all_notes:
        print(f"  ok   {where}:{line}  {why}\n         {text[:100]}")
    if all_notes:
        print()

    for where, line, why, text in all_fails:
        print(f"FAIL  {where}:{line}  {why}\n        {text[:110]}")

    print()
    if all_fails:
        print(f"{len(all_fails)} to fix.")
        return 1
    print("Voice clean.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
