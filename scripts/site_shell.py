"""Render the static studio shell from the homepage's shared chrome."""

import json
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
SITE = "https://bebendesign.com"
HOME = DOCS / "index.html"

ORG_ID = SITE + "/#organization"
WEBSITE_ID = SITE + "/#website"
PERSON_ID = SITE + "/about/#luis-howin-maina"
DEFAULT_IMAGE = "/assets/images/og/beben-design-cover.png"
DEFAULT_IMAGE_ALT = "Beben Design logo and wordmark over a dark workbench."


def absolute(url):
    return url if url.startswith(("http://", "https://")) else SITE + url


def organization_node():
    return {
        "@type": ["Organization", "ProfessionalService"],
        "@id": ORG_ID,
        "name": "Beben Design",
        "url": SITE + "/",
        "logo": {
            "@type": "ImageObject",
            "url": SITE + "/assets/icons/apple-touch-icon.png",
            "width": 180,
            "height": 180,
        },
        "image": SITE + DEFAULT_IMAGE,
        "description": (
            "Beben Design is an independent creative and technology studio in "
            "Nairobi, Kenya, offering branding, websites, photography and "
            "custom business systems."
        ),
        "founder": {"@id": PERSON_ID},
        "telephone": "+254114728233",
        "email": "hello.beben.design@gmail.com",
        "address": {
            "@type": "PostalAddress",
            "addressLocality": "Westlands",
            "addressRegion": "Nairobi",
            "addressCountry": "KE",
        },
        "areaServed": [
            {"@type": "City", "name": "Nairobi"},
            {"@type": "Country", "name": "Kenya"},
        ],
        "priceRange": "$$",
        "sameAs": [
            "https://www.instagram.com/beben.design/",
            "https://www.behance.net/beben_design",
            "https://github.com/luishowin",
            "https://www.linkedin.com/in/luishowin",
        ],
        "knowsAbout": [
            "Brand identity",
            "Website design",
            "Website development",
            "Commercial photography",
            "Search engine optimisation",
            "Digital business systems",
            "UX research",
            "Product design",
        ],
    }


def person_node():
    return {
        "@type": "Person",
        "@id": PERSON_ID,
        "name": "Luis Howin Maina",
        "jobTitle": "Founder and designer",
        "description": (
            "Luis Howin Maina is a UX researcher, designer and software "
            "builder, and the founder of Beben Design."
        ),
        "url": SITE + "/about/",
        "image": SITE + "/assets/images/luis-howin-maina.webp",
        "worksFor": {"@id": ORG_ID},
        "sameAs": [
            "https://github.com/luishowin",
            "https://www.linkedin.com/in/luishowin",
        ],
    }


def website_node():
    return {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        "url": SITE + "/",
        "name": "Beben Design",
        "description": (
            "The website of Beben Design, an independent creative and "
            "technology studio in Nairobi, Kenya."
        ),
        "publisher": {"@id": ORG_ID},
        "inLanguage": "en",
    }


def breadcrumb_node(path, name, parent=None):
    if path == "/":
        return None
    items = [("Home", "/")]
    if parent:
        items.append(parent)
    if items[-1][1] != path:
        items.append((name or "Page", path))
    elements = []
    for position, (label, target) in enumerate(items, 1):
        elements.append({
            "@type": "ListItem",
            "position": position,
            "name": label,
            "item": absolute(target),
        })
    return {
        "@type": "BreadcrumbList",
        "@id": absolute(path) + "#breadcrumb",
        "itemListElement": elements,
    }


def structured_data_script(path, title, description, *, page_type="WebPage",
                           image="", image_width=1200, image_height=630,
                           extra_nodes=None, main_entity=None,
                           breadcrumb_name="", breadcrumb_parent=None,
                           noindex=False):
    """One schema.org graph per page, with the studio entity reused by @id."""
    if noindex:
        return ""
    image = image or DEFAULT_IMAGE
    webpage = {
        "@type": page_type,
        "@id": absolute(path) + "#webpage",
        "url": absolute(path),
        "name": title,
        "description": description,
        "isPartOf": {"@id": WEBSITE_ID},
        "about": {"@id": ORG_ID},
        "inLanguage": "en",
        "primaryImageOfPage": {
            "@type": "ImageObject",
            "url": absolute(image),
            "width": int(image_width),
            "height": int(image_height),
        },
    }
    if main_entity:
        webpage["mainEntity"] = main_entity
    graph = [organization_node(), person_node(), website_node(), webpage]
    breadcrumb = breadcrumb_node(
        path, breadcrumb_name or title.split(" — ")[0], breadcrumb_parent
    )
    if breadcrumb:
        webpage["breadcrumb"] = {"@id": breadcrumb["@id"]}
        graph.append(breadcrumb)
    if extra_nodes:
        graph.extend(extra_nodes)
    payload = json.dumps(
        {"@context": "https://schema.org", "@graph": graph},
        indent=2,
        ensure_ascii=False,
    ).replace("<", "\\u003c")
    return f'    <script type="application/ld+json">\n{payload}\n    </script>\n'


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
                article=False, authoring_source="", image_alt="",
                image_width=1200, image_height=630, schema_type="WebPage",
                schema_extra=None, schema_main_entity=None,
                breadcrumb_name="", breadcrumb_parent=None,
                omit_canonical=False):
    home = HOME.read_text(encoding="utf-8")
    header, footer = chrome(current or path)
    shared_head = shared_block(home, "head")
    shared_scripts = shared_block(home, "scripts")
    body_class = "home-page site-page" + (f" {page_class}" if page_class else "")
    image = image or DEFAULT_IMAGE
    image_url = escape(absolute(image))
    alt_text = image_alt or (DEFAULT_IMAGE_ALT if image == DEFAULT_IMAGE else "")
    alt = f'    <meta property="og:image:alt" content="{escape(alt_text)}">\n' if alt_text else ''
    twitter_alt = f'    <meta name="twitter:image:alt" content="{escape(alt_text)}">\n' if alt_text else ''
    og_type = "article" if article else "website"
    robots = '    <meta name="robots" content="noindex, follow">\n' if noindex else ""
    canonical = escape(SITE + path)
    canonical_tag = "" if omit_canonical else f'    <link rel="canonical" href="{canonical}">\n'
    schema = structured_data_script(
        path, title, description, page_type=schema_type, image=image,
        image_width=image_width, image_height=image_height,
        extra_nodes=schema_extra, main_entity=schema_main_entity,
        breadcrumb_name=breadcrumb_name, breadcrumb_parent=breadcrumb_parent,
        noindex=noindex,
    )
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
{canonical_tag}{robots}{schema}    <meta property="og:type" content="{og_type}">
    <meta property="og:site_name" content="Beben Design">
    <meta property="og:title" content="{escape(title)}">
    <meta property="og:description" content="{escape(description)}">
    <meta property="og:url" content="{canonical}">
    <meta property="og:image" content="{image_url}">
    <meta property="og:image:width" content="{image_width}">
    <meta property="og:image:height" content="{image_height}">
{alt}    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{escape(title)}">
    <meta name="twitter:description" content="{escape(description)}">
    <meta name="twitter:image" content="{image_url}">
{twitter_alt}{shared_head}    <link rel="stylesheet" href="/assets/css/site.css?v=9.2">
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
