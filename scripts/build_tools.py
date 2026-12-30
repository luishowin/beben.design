#!/usr/bin/env python3
"""Tools generator for bebendesign.com.

Reads the registry at content/tools.json and the per-tool sources in
content/tools/<slug>/, renders each live tool into a single self-contained
docs/<slug>/index.html using scripts/templates/tool.html, and refreshes
every place the tool list is mirrored:

    docs/labs/index.html    the card grid, grouped by kind
    docs/sitemap.xml        the Labs block
    docs/llms.txt           the "## Labs" section
    docs/sprite.md          the "## The Labs" section

Usage:
    py scripts/build_tools.py

No dependencies. The output is committed to git like any other page.

Per-tool sources (all optional except body.html):
    content/tools/<slug>/body.html    inner markup of the tool column
    content/tools/<slug>/tool.css     scoped styles, appended to the shell
    content/tools/<slug>/tool.js      the tool logic, an IIFE using Tool.*
    content/tools/<slug>/vendor/*.js  third-party libraries, inlined first

Never hand-edit a generated docs/<slug>/index.html: the next build
overwrites it. Edit content/tools/ and rebuild. Nav, footer, or token
changes on the site must be mirrored in scripts/templates/tool.html.
"""

import html
import json
import re
import subprocess
import sys
from pathlib import Path

from site_shell import ORG_ID, structured_data_script

ROOT = Path(__file__).resolve().parent.parent
REGISTRY = ROOT / "content" / "tools.json"
SOURCES = ROOT / "content" / "tools"
TEMPLATE = ROOT / "scripts" / "templates" / "tool.html"
DOCS = ROOT / "docs"
SITEMAP = DOCS / "sitemap.xml"
LLMS = DOCS / "llms.txt"
SPRITE = DOCS / "sprite.md"
# Mirrors KNOWLEDGE_MAX_CHARS in cloudflare-worker/sprite-proxy.js.
SPRITE_MAX_CHARS = 12000

SITE = "https://bebendesign.com"
OG_IMAGE = SITE + "/assets/images/og/beben-design-cover.png"
MAX_STAGGER = 6

# Grid grouping. Order here is the order on the page.
PILLARS = [
    ("free", "Free tools",
     "Small, single-purpose utilities that run in the tab."),
    ("apps", "Apps",
     "Installable, offline-first things that do more than one job."),
    ("experiments", "Experiments",
     "Hardware and open projects, documented as they are built."),
]

# Run modes. Badges on the card, and a promise each. Every one of them is
# checked against what the build actually produced, because a badge saying
# "nothing leaves the tab" is worth exactly as much as the check behind it.
RUN_MODES = {
    "browser":   "Runs in the tab. Nothing you paste is uploaded.",
    "download":  "One HTML file. Keep it, run it offline.",
    "self-host": "Put that file on your own server.",
    "install":   "Add it to a home screen and open it offline.",
}

# An off-site script, or any way of getting data off the page, contradicts
# the browser badge. Checked against the rendered output, not the sources.
LEAKS = [
    (re.compile(r'<script[^>]+src="https?://', re.I), "an off-site script"),
    (re.compile(r"\bfetch\s*\(", re.I), "a fetch() call"),
    (re.compile(r"\bXMLHttpRequest\b"), "an XMLHttpRequest"),
    (re.compile(r"\bnavigator\.sendBeacon\b"), "a sendBeacon call"),
    (re.compile(r"\bnew\s+WebSocket\b"), "a WebSocket"),
    (re.compile(r"<form[^>]+action=", re.I), "a form that posts somewhere"),
]

warnings = []


def warn(msg):
    warnings.append(msg)
    print("  WARNING: " + msg)


def esc(text):
    return html.escape(str(text), quote=True)


# ── REGISTRY ──────────────────────────────────────────────────────────

def load_registry():
    if not REGISTRY.is_file():
        sys.exit(f"Registry not found: {REGISTRY}")
    try:
        data = json.loads(REGISTRY.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        sys.exit(f"content/tools.json is not valid JSON: {e}")

    tools = data.get("tools")
    if not tools:
        sys.exit("content/tools.json has no 'tools' array.")

    seen = set()
    pillars = {p[0] for p in PILLARS}
    for tool in tools:
        for key in ("slug", "name", "tag", "pillar", "status", "description"):
            if not tool.get(key):
                sys.exit(f"Tool entry is missing '{key}': {tool.get('slug', tool)!r}")

        slug = tool["slug"]
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
            sys.exit(f"Slug {slug!r} must be lowercase words joined by hyphens.")
        if slug in seen:
            sys.exit(f"Duplicate slug {slug!r} in content/tools.json.")
        seen.add(slug)

        if tool["pillar"] not in pillars:
            sys.exit(f"{slug}: unknown pillar {tool['pillar']!r}. "
                     f"Expected one of {sorted(pillars)}.")
        if tool["status"] not in ("live", "soon"):
            sys.exit(f"{slug}: status must be 'live' or 'soon', got {tool['status']!r}.")

        tool["generated"] = tool["status"] == "live" and not tool.get("external_url")
        if tool["generated"]:
            for key in ("number", "h1", "lead", "meta_title", "meta_description"):
                if not tool.get(key):
                    sys.exit(f"{slug}: live generated tools need '{key}' in the registry.")

        modes = tool.get("run_modes") or []
        if not isinstance(modes, list):
            sys.exit(f"{slug}: run_modes must be a list, got {modes!r}.")
        for mode in modes:
            if mode not in RUN_MODES:
                sys.exit(f"{slug}: unknown run mode {mode!r}. "
                         f"Expected some of {sorted(RUN_MODES)}.")
        if len(set(modes)) != len(modes):
            sys.exit(f"{slug}: run_modes repeats a mode: {modes!r}.")
        if modes and tool["status"] != "live":
            sys.exit(f"{slug}: only live tools may claim run modes. Nothing is "
                     "built for a 'soon' tool, so nothing can be checked.")
        if "download" in modes and not tool["generated"]:
            sys.exit(f"{slug}: claims 'download', but this script does not "
                     "generate a standalone file for it, so there is nothing "
                     "to download.")
        if "self-host" in modes and "download" not in modes:
            sys.exit(f"{slug}: claims 'self-host' without 'download'. You "
                     "cannot host a file you cannot get.")

        copy_text = " ".join(str(tool.get(k, "")) for k in
                             ("name", "description", "lead", "meta_title", "meta_description"))
        if "—" in copy_text:
            warn(f"{slug}: registry copy contains an em dash; site copy uses "
                 "hyphens, colons, or commas instead.")

    return tools


def tool_url(tool):
    external = tool.get("external_url")
    if external:
        if external.startswith("../"):
            return SITE + "/" + external[3:]
        if external.startswith("/"):
            return SITE + external
        return external
    return f"{SITE}/{tool['slug']}/"


def download_name(tool):
    return tool.get("download_name") or f"beben-{tool['slug']}.html"


# ── TOOL PAGES ────────────────────────────────────────────────────────

def h1_html(raw):
    """'QR Code|Generator' -> two lines, the last in the red highlight box."""
    parts = [p.strip() for p in raw.split("|") if p.strip()]
    if not parts:
        return ""
    lead = [esc(p) for p in parts[:-1]]
    last = f'<span class="highlight-box">{esc(parts[-1])}</span>'
    return " <br>".join(lead + [last])


def specs_html(rows):
    out = []
    for row in rows or []:
        label, value = row[0], row[1]
        cls = ' class="spec-value accent"' if len(row) > 2 and row[2] == "accent" \
            else ' class="spec-value"'
        out.append(
            '            <div class="spec-row">\n'
            f'                <span class="spec-label">{esc(label)}</span>\n'
            f'                <span{cls}>{esc(value)}</span>\n'
            "            </div>")
    return "\n".join(out)


def vendor_js(src_dir):
    vendor_dir = src_dir / "vendor"
    if not vendor_dir.is_dir():
        return ""
    blocks = []
    for path in sorted(vendor_dir.glob("*.js")):
        notice = (vendor_dir / (path.stem + ".txt"))
        header = notice.read_text(encoding="utf-8").strip() if notice.is_file() \
            else f"Vendored third-party library: {path.name}"
        indented = "\n".join("   " + line if line.strip() else ""
                             for line in header.splitlines())
        blocks.append(
            "\n<!-- Vendored so this page works with no network. -->\n"
            "<script>\n"
            "/* " + path.name + "\n" + indented + "\n*/\n"
            + path.read_text(encoding="utf-8").rstrip() + "\n"
            "</script>")
    return "".join(blocks)


def indent(text, spaces):
    pad = " " * spaces
    return "\n".join(pad + line if line.strip() else "" for line in text.splitlines())


def build_tool_page(tool, template):
    slug = tool["slug"]
    src = SOURCES / slug
    body_file = src / "body.html"
    if not body_file.is_file():
        sys.exit(f"{slug}: content/tools/{slug}/body.html is missing.")

    body = body_file.read_text(encoding="utf-8").rstrip()
    css_file, js_file = src / "tool.css", src / "tool.js"
    css = css_file.read_text(encoding="utf-8").rstrip() if css_file.is_file() else ""
    js = js_file.read_text(encoding="utf-8").rstrip() if js_file.is_file() else ""

    if "—" in body:
        warn(f"{slug}: body.html contains an em dash.")

    canonical = tool_url(tool)
    app_id = canonical + "#app"
    application = {
        "@type": "SoftwareApplication",
        "@id": app_id,
        "name": tool["name"],
        "url": canonical,
        "description": tool["description"],
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any",
        "isAccessibleForFree": True,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        "publisher": {"@id": ORG_ID},
    }
    schema = structured_data_script(
        f"/{slug}/", tool["meta_title"], tool["meta_description"],
        image=OG_IMAGE, extra_nodes=[application],
        main_entity={"@id": app_id},
        breadcrumb_name=tool["name"], breadcrumb_parent=("Labs", "/labs/"),
    )
    page = template
    for token, value in {
        "{{GENERATED_COMMENT}}": (
            "<!-- GENERATED by scripts/build_tools.py from content/tools/" + slug
            + "/. Do not hand-edit; edit the source and rebuild. -->"),
        "{{META_TITLE}}": esc(tool["meta_title"]),
        "{{META_DESCRIPTION}}": esc(tool["meta_description"]),
        "{{CANONICAL_URL}}": canonical,
        "{{OG_IMAGE}}": OG_IMAGE,
        "{{SCHEMA_JSON}}": schema,
        "{{PAGE_LABEL}}": esc(f"Beben Labs · {tool['tag']}"),
        "{{H1_HTML}}": h1_html(tool["h1"]),
        "{{LEAD}}": esc(tool["lead"]),
        "{{SPECS_HTML}}": specs_html(tool.get("specs")),
        "{{TOAST_TEXT}}": esc(tool.get("toast", "Copied to clipboard.")),
    }.items():
        page = page.replace(token, value)

    # Content last, so nothing inside it is scanned for other tokens.
    page = page.replace("{{VENDOR_JS}}", vendor_js(src))
    page = page.replace("{{TOOL_CSS}}", indent(css, 8))
    page = page.replace("{{TOOL_HTML}}", indent(body, 8))
    page = page.replace("{{TOOL_JS}}", js)

    left = re.findall(r"\{\{[A-Z_]+\}\}", page)
    if left:
        sys.exit(f"{slug}: template placeholders left unfilled: {sorted(set(left))}")

    verify_browser_badge(tool, page)

    out = DOCS / slug / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8", newline="\n")
    return out


# ── TOOLS INDEX GRID ──────────────────────────────────────────────────

def run_modes_html(tool, indent):
    """The badge row. Empty string for a tool that claims nothing."""
    modes = tool.get("run_modes") or []
    if not modes:
        return ""
    badges = "".join(
        f'<span class="run-badge" title="{esc(RUN_MODES[m])}">{esc(m)}</span>'
        for m in modes)
    return (f'\n{indent}<p class="run-modes">'
            f'<span class="visually-hidden">Runs as: </span>{badges}</p>')


def card_html(tool, stagger):
    slug = tool["slug"]
    i = min(stagger, MAX_STAGGER)
    tag = f'<span class="card-tag">{esc(tool["tag"])}</span>'
    title = f'<h3>{esc(tool["name"])}</h3>'
    desc = f'<p>{esc(tool["description"])}</p>'
    modes = run_modes_html(tool, " " * 28)

    if tool["status"] == "soon":
        return (f'                    <article class="tool-card tool-card--soon" data-reveal style="--i:{i}">\n'
                '                        <div class="card-body">\n'
                f'                            {tag}\n'
                f'                            {title}\n'
                f'                            {desc}\n'
                "                        </div>\n"
                '                        <div class="card-footer">\n'
                '                            <span class="card-open">Coming soon</span>\n'
                "                        </div>\n"
                "                    </article>")

    href = tool.get("external_url") or f"../{slug}/"
    open_label = tool.get("card_open", "Open tool &nearr;")

    banner = ""
    classes = "tool-card tool-card--" + slug
    if tool.get("banner"):
        banner = f'                        <img class="card-banner" src="{esc(tool["banner"])}" alt="" loading="lazy" decoding="async">\n'

    footer = f'                            <a href="{esc(href)}" class="card-open">{open_label}</a>\n'
    if tool.get("note_url"):
        footer += (f'                            <a href="{esc(tool["note_url"])}" '
                   'class="card-build-note">Build note &nearr;</a>\n')
    if tool["generated"]:
        footer += (f'                            <a href="../{slug}/index.html"\n'
                   '                               class="card-download"\n'
                   f'                               download="{esc(download_name(tool))}"\n'
                   '                               title="Download as a standalone HTML file">&darr; .HTML</a>\n')

    return (f'                    <article class="{classes}" data-reveal style="--i:{i}">\n'
            + banner
            + f'                        <a href="{esc(href)}" class="card-body">\n'
            f'                            {tag}\n'
            f'                            {title}\n'
            f'                            {desc}{modes}\n'
            "                        </a>\n"
            '                        <div class="card-footer">\n'
            + footer
            + "                        </div>\n"
            "                    </article>")


def grid_html(tools):
    groups = []
    for key, title, note in PILLARS:
        members = [t for t in tools if t["pillar"] == key and t["status"] == "live"]
        if not members:
            continue
        cards = [card_html(t, n + 1) for n, t in enumerate(members)]
        groups.append(
            '            <div class="tool-group">\n'
            '                <div class="group-head" data-reveal style="--i:0">\n'
            f'                    <h2 class="group-title">{esc(title)}</h2>\n'
            f'                    <p class="group-note">{esc(note)}</p>\n'
            "                </div>\n"
            '                <div class="tools-grid">\n'
            + "\n\n".join(cards) + "\n"
            "                </div>\n"
            "            </div>")
    return "\n\n".join(groups)


def next_up_html(tools):
    soon = [t["name"] for t in tools if t["status"] == "soon"]
    if not soon:
        return ""
    return ('            <p class="tools-next" data-reveal>'
            '<strong>Next up:</strong> ' + esc(", ".join(soon)) + '.</p>')


def verify_browser_badge(tool, rendered):
    """A tool claiming 'browser' must have no way to send anything anywhere.

    Run against the finished page, so an inlined vendor library counts. The
    site's own fonts and favicons are requests too, but they carry nothing
    the visitor typed, which is what the badge is about.
    """
    if "browser" not in (tool.get("run_modes") or []):
        return
    for pattern, what in LEAKS:
        if pattern.search(rendered):
            sys.exit(f"{tool['slug']}: claims the 'browser' badge, but the "
                     f"generated page contains {what}. Either the badge is "
                     "wrong or the tool is.")


def collection_html(tools):
    return "\n\n".join(filter(None, (grid_html(tools), next_up_html(tools))))


def git_date(path):
    """Date (YYYY-MM-DD) of the last commit that touched path, or "" outside git."""
    try:
        out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", str(path)],
                             cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return ""
    return out


def update_sitemap(tools):
    labs_date = max(filter(None, [git_date(ROOT / "content" / "tools.json"),
                                  git_date(ROOT / "content" / "site" / "labs.html")]), default="")
    start = "<!-- tools:start (managed by scripts/build_tools.py) -->"
    end = "<!-- tools:end -->"
    entries = [
        "  <url>\n"
        f"    <loc>{SITE}/labs/</loc>\n"
        + (f"    <lastmod>{labs_date}</lastmod>\n" if labs_date else "")
        + "    <changefreq>weekly</changefreq>\n"
        "    <priority>0.7</priority>\n"
        "  </url>"
    ]
    for tool in tools:
        if tool["status"] != "live" or tool.get("external_url"):
            continue
        lastmod = git_date(ROOT / "content" / "tools" / tool["slug"])
        entries.append(
            "  <url>\n"
            f"    <loc>{tool_url(tool)}</loc>\n"
            + (f"    <lastmod>{lastmod}</lastmod>\n" if lastmod else "")
            + "    <changefreq>monthly</changefreq>\n"
            "    <priority>0.6</priority>\n"
            "  </url>")
    block = "\n\n".join(entries)

    xml = SITEMAP.read_text(encoding="utf-8")
    if start in xml and end in xml:
        pattern = re.escape(start) + r".*?" + re.escape(end)
        xml = re.sub(pattern, lambda _: start + "\n\n" + block + "\n\n  " + end,
                     xml, flags=re.DOTALL)
    else:
        xml = xml.replace("</urlset>",
                          "  " + start + "\n\n" + block + "\n\n  " + end + "\n\n</urlset>")
    SITEMAP.write_text(xml, encoding="utf-8", newline="\n")


def replace_md_section(path, heading, body):
    text = path.read_text(encoding="utf-8")
    pattern = re.compile(r"^" + re.escape(heading) + r"\s*\n.*?(?=^## |\Z)",
                         re.MULTILINE | re.DOTALL)
    if not pattern.search(text):
        sys.exit(f"{path.name}: no '{heading}' section to manage.")
    text = pattern.sub(lambda _: heading + "\n\n" + body + "\n\n", text, count=1)
    path.write_text(text, encoding="utf-8", newline="\n")


def update_llms(tools):
    lines = [
        f"- [Labs]({SITE}/labs/): Free browser tools, offline-first apps and hardware "
        "experiments. The free tools use no accounts or uploads and download as "
        "standalone HTML files that run offline."
    ]
    for tool in tools:
        if tool["status"] != "live":
            continue
        lines.append(f"- [{tool['name']}]({tool_url(tool)}): {tool['description']}")

    soon = [t["name"] for t in tools if t["status"] == "soon"]
    if soon:
        lines.append("- In development: " + ", ".join(soon) + ".")
    replace_md_section(LLMS, "## Labs", "\n".join(lines))


def update_sprite(tools):
    live = [t for t in tools if t["status"] == "live"]
    soon = [t for t in tools if t["status"] == "soon"]
    lines = [
        "- The Labs at /labs/ collect the free tools, apps and experiments. The free",
        "  tools run entirely in the browser: no accounts, no uploads, no data",
        "  collection. Each one can be downloaded as a single HTML file that keeps",
        "  working offline forever.",
        "- Live now:",
    ]
    for tool in live:
        path = tool_url(tool).replace(SITE, "")
        lines.append(f"  - {tool['name']} ({path}): {tool['description']}")
    if soon:
        lines.append("- In development: " + ", ".join(t["name"] for t in soon) + ".")
    replace_md_section(SPRITE, "## The Labs", "\n".join(lines))

    # The Worker slices sprite.md at KNOWLEDGE_MAX_CHARS with no error, so an
    # over-long file loses its tail and Sprite quietly forgets whatever was at
    # the bottom. Keep this in step with cloudflare-worker/sprite-proxy.js.
    size = len(SPRITE.read_text(encoding="utf-8"))
    if size > SPRITE_MAX_CHARS:
        sys.exit(f"docs/sprite.md is {size} chars, over the Worker's "
                 f"{SPRITE_MAX_CHARS} limit. It would be truncated silently. "
                 f"Trim it, or raise KNOWLEDGE_MAX_CHARS in "
                 f"cloudflare-worker/sprite-proxy.js to match.")
    if size > SPRITE_MAX_CHARS * 0.9:
        warn(f"docs/sprite.md is {size} chars, within 10% of the Worker's "
             f"{SPRITE_MAX_CHARS} limit.")


def check_orphans(tools):
    for tool in tools:
        if tool["status"] == "soon" and (DOCS / tool["slug"]).is_dir():
            warn(f"docs/{tool['slug']}/ exists but the registry marks it "
                 "'soon'; flip it to 'live' or delete the folder.")
        if tool["generated"] and not (SOURCES / tool["slug"]).is_dir():
            warn(f"content/tools/{tool['slug']}/ is missing for a live tool.")


# ── MAIN ──────────────────────────────────────────────────────────────

def main():
    from build_site import build_page

    print("Building tools...")
    tools = load_registry()
    template = TEMPLATE.read_text(encoding="utf-8")

    built = 0
    for tool in tools:
        if tool["generated"]:
            out = build_tool_page(tool, template)
            print(f"  wrote {out.relative_to(ROOT)}")
            built += 1

    live_tools = [tool for tool in tools if tool["status"] == "live"]
    labs_list = {
        "@type": "ItemList",
        "@id": SITE + "/labs/#tools",
        "name": "Beben Labs tools and projects",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": position,
                "name": tool["name"],
                "url": tool_url(tool),
            }
            for position, tool in enumerate(live_tools, 1)
        ],
    }
    build_page(
        "labs", collection_html(tools),
        schema_extra=[labs_list],
        schema_main_entity={"@id": labs_list["@id"]},
    )
    print("  rebuilt docs/labs/index.html")
    update_sitemap(tools)
    print("  updated docs/sitemap.xml (tools block)")
    update_llms(tools)
    print("  updated docs/llms.txt (Labs section)")
    update_sprite(tools)
    print("  updated docs/sprite.md (The Labs section)")
    check_orphans(tools)

    live = sum(1 for t in tools if t["status"] == "live")
    soon = sum(1 for t in tools if t["status"] == "soon")
    print(f"Done: {len(tools)} cards ({live} live, {soon} coming soon), "
          f"{built} pages generated.")
    if warnings:
        print(f"{len(warnings)} warning(s) above.")


if __name__ == "__main__":
    main()
