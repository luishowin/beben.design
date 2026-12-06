"""Render the static studio shell from the homepage's shared chrome."""

import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
SITE = "https://bebendesign.com"
HOME = DOCS / "index.html"


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.is_file() or path.read_text(encoding="utf-8") != text:
        path.write_text(text, encoding="utf-8", newline="\n")
    return path


def chrome(current=""):
    home = HOME.read_text(encoding="utf-8")
    header = re.search(r'    <header class="home-header">.*?</header>', home, re.S).group()
    footer = re.search(r'    <footer class="home-footer">.*?</footer>', home, re.S).group()
    header = header.replace(' aria-current="page"', '')
    if current == "/contact/":
        header = header.replace('href="/contact/"', 'href="/contact/" aria-current="page"')
    elif current:
        header = header.replace(f'<li><a href="{current}"', f'<li><a href="{current}" aria-current="page"')
    return header, footer


def shared_block(home, name):
    start = f"    <!-- shared {name}:start -->\n"
    end = f"    <!-- shared {name}:end -->"
    return home.split(start, 1)[1].split(end, 1)[0]


def render_page(path, title, description, body, *, image="", current="",
                page_class="", extra_head="", scripts="", noindex=False,
                article=False, authoring_source="", image_alt=""):
    home = HOME.read_text(encoding="utf-8")
    header, footer = chrome(current or path)
    shared_head = shared_block(home, "head")
    shared_scripts = shared_block(home, "scripts")
    body_class = "home-page site-page" + (f" {page_class}" if page_class else "")
    alt = f'    <meta property="og:image:alt" content="{escape(image_alt)}">\n' if image_alt else ''
    image = image or "/assets/images/og/beben-design-cover.png"
    og_type = "article" if article else "website"
    robots = '    <meta name="robots" content="noindex, follow">\n' if noindex else ""
    canonical = escape(SITE + path)
    source = f"<!-- Generated from {authoring_source}. Edit the source and rebuild. -->\n" if authoring_source else ""
    return f"""<!DOCTYPE html>
{source}<html lang="en" data-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <meta name="theme-color" content="#f7f4f0" data-light="#f7f4f0" data-dark="#000000">
    <title>{escape(title)}</title>
    <meta name="description" content="{escape(description)}">
    <link rel="canonical" href="{canonical}">
{robots}    <meta property="og:type" content="{og_type}">
    <meta property="og:site_name" content="Beben Design">
    <meta property="og:title" content="{escape(title)}">
    <meta property="og:description" content="{escape(description)}">
    <meta property="og:url" content="{canonical}">
    <meta property="og:image" content="{escape(SITE + image)}">
{alt}    <meta name="twitter:card" content="summary_large_image">
{shared_head}    <link rel="stylesheet" href="/assets/css/site.css?v=9.0">
{extra_head}</head>
<body class="{body_class}" id="top">
    <a class="home-skip" href="#main-content">Skip to content</a>
{header}

    <main id="main-content" tabindex="-1">
{body.rstrip()}
    </main>

{footer}

{shared_scripts}{scripts}</body>
</html>
"""


def redirect(path, destination):
    target = escape(destination)
    canonical = escape(SITE + destination)
    return write(path, f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, follow">
    <title>Page moved | Beben Design</title>
    <link rel="canonical" href="{canonical}">
    <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
    <meta http-equiv="refresh" content="0; url={target}">
</head>
<body>
    <p>This page has moved. <a href="{target}">Continue to the new page</a>.</p>
</body>
</html>
""")
