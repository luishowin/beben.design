#!/usr/bin/env python3
"""Report static source measurements for bebendesign.com.

What is measured, and how:

    pages              .html under docs/, minus the arcade sub-app at
                       docs/games/ and minus 404.html, which is served but
                       not navigated to
    internal_links     every href/src on every page that points inside the
                       site, resolved against docs/. Script bodies are
                       stripped first: JS builds URLs by concatenation and
                       those fragments are not links
    css_and_js         the stylesheets and scripts docs/index.html actually
                       references, summed off disk
    javascript_deps    <script src> pointing at another origin, across the
                       studio's own pages
    analytics_scripts  source integrations matching known tracker vendors
    cookie_access_sources  shipped source files referencing document.cookie

The last two are static source scans, not runtime measurements. They include
the consent-gated GA4 integration and its cookie cleanup code, but do not
count how many cookies Google sets or how many visitors accept analytics.

Client prototypes are excluded from the dependency and tracker counts.
docs/kemmy-spa-concierge-preview/ loads 31 images from Unsplash; that is a
mock of somebody else's site and says nothing about how this one is built.
They stay in the page and link counts, because they are pages and their
links do have to resolve.

Usage:
    python3 scripts/build_status.py            report measurements
    python3 scripts/build_status.py --check    exit 1 if internal links are broken
"""

import re
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
HOME = DOCS / "index.html"
POSTS = ROOT / "content" / "blog"
REGISTRY = ROOT / "content" / "tools.json"

# The arcade is a separate sub-app with its own shell, service worker and
# fonts. It is counted as one product below, not as thirteen pages.
ARCADE = "games/"
# Mocks of other people's sites. See the module docstring.
PROTOTYPES = ("kemmy-spa-concierge-preview/", "redoubt/")

# Client work is counted off /work/, where every card is an external link to a
# live site. That is the number the rework's proof section promises.
WORK = DOCS / "work" / "index.html"

# Matched against code surfaces only: script bodies, and the URL of every
# request the markup makes. Never against prose. The Sprite case study names
# five of these vendors in a sentence about not using any of them, and a
# substring search over the whole page reports that as three trackers.
TRACKERS = [
    (r"google-analytics\.com", "Google Analytics"),
    (r"googletagmanager\.com/gtag/", "Google Analytics"),
    (r"googletagmanager\.com", "Tag Manager"),
    (r"\bgtag\s*\(", "gtag()"),
    (r"\bdataLayer\b", "dataLayer"),
    (r"plausible\.io", "Plausible"),
    (r"usefathom\.com", "Fathom"),
    (r"\bmatomo\b", "Matomo"),
    (r"\bhotjar\b", "Hotjar"),
    (r"\bmixpanel\b", "Mixpanel"),
    (r"\bsegment\.com", "Segment"),
    (r"connect\.facebook\.net", "Meta Pixel"),
    (r"clarity\.ms", "Clarity"),
    (r"\bposthog\b", "PostHog"),
    (r"\bumami\b", "Umami"),
    (r"cloudflareinsights\.com", "Cloudflare Insights"),
]

SCRIPT_BODY = re.compile(r"<script(?![^>]*\bsrc=)[^>]*>.*?</script>", re.S)
STYLE_BODY = re.compile(r"<style[^>]*>.*?</style>", re.S)

warnings = []


def warn(msg):
    warnings.append(msg)
    print("  WARNING: " + msg)


def rel(path):
    return str(path.relative_to(DOCS)).replace("\\", "/")


def is_arcade(path):
    return rel(path).startswith(ARCADE)


def is_prototype(path):
    return rel(path).startswith(PROTOTYPES)


def html_pages():
    return sorted(DOCS.rglob("*.html"))


def strip_code(text):
    """Markup with script and style bodies removed.

    A URL assembled in JavaScript is not a link. Without this, the arcade's
    `'./' + last + '/'` and the QR tool's inlined vendor library both read as
    broken hrefs, which is how you end up publishing "2 broken links" about a
    site that has none.
    """
    return STYLE_BODY.sub("", SCRIPT_BODY.sub("", text))


# ── MEASUREMENTS ──────────────────────────────────────────────────────

def count_pages():
    return sum(1 for p in html_pages()
               if not is_arcade(p) and rel(p) != "404.html")


def resolves(target):
    return target.is_file() or (target / "index.html").is_file()


def check_links():
    """Every internal href/src on every page, resolved against docs/."""
    checked = broken = 0
    docs_abs = DOCS.resolve()
    for page in html_pages():
        markup = strip_code(page.read_text(encoding="utf-8", errors="replace"))
        for m in re.finditer(r'(?:href|src)="([^"]+)"', markup):
            raw = m.group(1)
            if raw.startswith(("mailto:", "tel:", "data:", "javascript:", "#")):
                continue
            parsed = urllib.parse.urlparse(raw)
            if parsed.scheme in ("http", "https"):
                if parsed.netloc not in ("bebendesign.com", "www.bebendesign.com"):
                    continue
            elif parsed.netloc:
                continue
            path = urllib.parse.unquote(parsed.path)
            if not path:
                continue
            checked += 1
            if path.startswith("/"):
                target = (DOCS / path.lstrip("/")).resolve()
            else:
                target = (page.parent / path).resolve()
            inside = target == docs_abs or docs_abs in target.parents
            if not inside or not resolves(target):
                broken += 1
                warn(f"broken link in {rel(page)}: {raw}")
    return checked, broken


def homepage_weight():
    """Bytes of CSS and JS the homepage references, read off disk."""
    markup = HOME.read_text(encoding="utf-8")
    total = 0
    seen = []
    refs = re.findall(r'<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"', markup)
    refs += re.findall(r'<script[^>]+src="([^"]+)"', markup)
    for ref in refs:
        if urllib.parse.urlparse(ref).netloc:
            continue
        path = urllib.parse.urlparse(ref).path
        asset = ((DOCS / path.lstrip("/")) if path.startswith("/") else (HOME.parent / path)).resolve()
        if not asset.is_file():
            warn(f"homepage references a missing asset: {ref}")
            continue
        total += asset.stat().st_size
        seen.append(rel(asset))
    if not seen:
        warn("no local CSS or JS found on the homepage")
    return total, seen


def studio_pages():
    return [p for p in html_pages() if not is_arcade(p) and not is_prototype(p)]


def count_js_deps():
    hosts = set()
    for page in studio_pages():
        markup = page.read_text(encoding="utf-8")
        for src in re.findall(r'<script[^>]+src="([^"]+)"', markup):
            host = urllib.parse.urlparse(src).netloc
            if host:
                hosts.add(host)
    return len(hosts), sorted(hosts)


def code_surface(markup):
    """The parts of a page that can execute or fetch.

    Script bodies, every src/href the markup requests, and inline event
    handlers. Prose is deliberately not included: a page is allowed to write
    the word "Plausible" in a sentence explaining that it does not load it.
    """
    parts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", markup, re.S)
    parts += re.findall(r'(?:src|href)="([^"]+)"', markup)
    parts += re.findall(r'\son[a-z]+="([^"]*)"', markup)
    return "\n".join(parts)


def count_analytics():
    hits = []
    sources = [(rel(page), code_surface(page.read_text(encoding="utf-8")))
               for page in studio_pages()]
    sources += [(rel(path), path.read_text(encoding="utf-8"))
                for path in (DOCS / "assets" / "JS").glob("*.js")]
    for source, code in sources:
        for pattern, vendor in TRACKERS:
            if re.search(pattern, code, re.I):
                hits.append(f"{source}: {vendor}")
                break  # Count source integrations, not matching vendor aliases.
    return len(hits), hits


def count_cookies():
    hits = []
    for path in list(DOCS.rglob("*.html")) + list(DOCS.rglob("*.js")):
        if "document.cookie" in path.read_text(encoding="utf-8", errors="replace"):
            hits.append(rel(path))
    return len(hits), hits


def count_tools():
    """Live tools that are pages on this site, not links off it."""
    import json
    raw = json.loads(REGISTRY.read_text(encoding="utf-8"))
    return sum(1 for t in raw["tools"]
               if t.get("status") == "live" and not t.get("external_url"))


def count_games():
    return sum(1 for p in (DOCS / "games").iterdir()
               if p.is_dir() and (p / "index.html").is_file())


def count_client_projects():
    text = WORK.read_text(encoding="utf-8")
    return len(re.findall(r'class="proj-card"', text))


def count_posts():
    return len(list(POSTS.glob("*.md")))


def kb(n):
    return f"{round(n / 1024)} KB"


def measure():
    return {
        "pages": count_pages(),
        "links": check_links(),
        "weight": homepage_weight(),
        "deps": count_js_deps(),
        "analytics": count_analytics(),
        "cookies": count_cookies(),
        "tools": count_tools(),
        "games": count_games(),
        "client_projects": count_client_projects(),
        "posts": count_posts(),
    }


def report(figures):
    checked, broken = figures["links"]
    weight, assets = figures["weight"]
    deps, hosts = figures["deps"]
    trackers, tracker_hits = figures["analytics"]
    cookies, cookie_hits = figures["cookies"]
    print(f"  pages              {figures['pages']}")
    print(f"  internal_links     {checked} checked, {broken} broken")
    print(f"  css_and_js         {kb(weight)} from {', '.join(assets)}")
    print(f"  javascript_deps    {deps}" + (f" ({', '.join(hosts)})" if hosts else ""))
    print(f"  analytics_scripts  {trackers}" + (f" ({tracker_hits[0]})" if tracker_hits else ""))
    print(f"  cookie_access_sources  {cookies}" + (f" ({cookie_hits[0]})" if cookie_hits else ""))
    print(f"  tools {figures['tools']}, games {figures['games']}, "
          f"client projects {figures['client_projects']}, posts {figures['posts']}")


def main():
    print("Measuring the site...")
    figures = measure()
    report(figures)

    _, broken = figures["links"]
    if "--check" in sys.argv and broken:
        return 1
    return 0


if __name__ == "__main__":
    code = main()
    if warnings:
        print(f"\n{len(warnings)} warning(s).")
    sys.exit(code)
