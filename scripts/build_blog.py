#!/usr/bin/env python3
"""Build the Journal from content/blog/ and preserve old Blog URLs."""

import re
import sys
from datetime import date
from email.utils import formatdate
from html import escape
from textwrap import indent

try:
    import markdown
except ImportError:
    sys.exit("Install the Markdown dependency with: python3 -m pip install markdown")

from site_shell import (
    DOCS, ORG_ID, PERSON_ID, ROOT, SITE, WEBSITE_ID, redirect, render_page, write,
)

CONTENT = ROOT / "content" / "blog"
OUT = DOCS / "journal"
LEGACY = DOCS / "blog"
DESCRIPTION = (
    "Practical advice on design, websites, photography, technology and "
    "independent business, written by Beben Design in Nairobi, Kenya."
)
FEED_LINK = '    <link rel="alternate" type="application/rss+xml" title="Beben Design Journal" href="/journal/feed.xml">\n'
LEGACY_SLUGS = {
    "tools-you-can-own", "rev-log-format-first", "building-sprite",
    "beben-arcade-offline", "codex-offline-library", "what-a-website-actually-costs",
    "how-to-brief-a-designer", "before-you-redesign", "your-domain-and-email",
    "what-foundational-seo-gets-you",
}


def load_posts():
    posts = []
    slugs = set()
    for source in sorted(CONTENT.glob("*.md")):
        match = re.fullmatch(r"---[ \t]*\n(.*?)\n---[ \t]*\n(.*)", source.read_text(encoding="utf-8"), re.S)
        if not match:
            sys.exit(f"{source.name}: missing front matter")
        meta = {}
        for line in match[1].splitlines():
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            key, separator, value = line.partition(":")
            if not separator:
                sys.exit(f"{source.name}: invalid front matter line: {line}")
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
                value = value[1:-1]
            meta[key.strip().lower()] = value
        if meta.get("draft", "").lower() in ("true", "yes", "1"):
            continue
        if not all(meta.get(key) for key in ("title", "description", "date")):
            sys.exit(f"{source.name}: title, description and date are required")
        slug = meta.get("slug") or re.sub(r"^\d{4}-\d{2}-\d{2}-", "", source.stem)
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug) or slug in slugs:
            sys.exit(f"{source.name}: invalid or duplicate slug: {slug}")
        slugs.add(slug)
        lane = meta.get("lane") or "build"
        if lane not in {"buyer", "build"}:
            sys.exit(f"{source.name}: lane must be buyer or build")
        if any(not re.fullmatch(r"[1-9]\d*", meta.get(key, default))
               for key, default in (("hero_width", "1200"), ("hero_height", "630"))):
            sys.exit(f"{source.name}: hero dimensions must be positive integers")
        try:
            published = date.fromisoformat(meta["date"])
        except ValueError:
            sys.exit(f"{source.name}: date must be YYYY-MM-DD")
        posts.append({
            **meta,
            "slug": slug, "lane": lane, "published": published, "source": source.relative_to(ROOT),
            "author": meta.get("author", "Luis"),
            "minutes": max(1, round(len(re.findall(r"\w+", match[2])) / 200)),
            "body": markdown.markdown(match[2], extensions=["extra"]),
        })
    return sorted(posts, key=lambda post: (post["published"], post["slug"]), reverse=True)


def post_path(post):
    return f"/journal/{post['slug']}/"


def post_byline(post):
    published = post["published"]
    return (f'<time datetime="{published}">{published:%d %B %Y}</time>'
            f'<span>{escape(post["author"])}</span><span>{post["minutes"]} min read</span>')


def render_post(post, neighbours):
    path = post_path(post)
    title = escape(post["title"])
    title_tag = post.get("meta_title") or f'{post["title"]} — Beben Design'
    image = post.get("hero_image", "")
    alt = post.get("hero_alt", "")
    width, height = post.get("hero_width", "1200"), post.get("hero_height", "630")
    figure = (f'                <figure class="site-media"><img src="{escape(image)}" alt="{escape(alt)}" width="{width}" height="{height}"></figure>\n'
              if image else "")
    lane = "For business owners" if post["lane"] == "buyer" else "Build notes"
    back = "/journal/" if post["lane"] == "buyer" else "/journal/#build-notes"
    back_label = "Back to the Journal" if post["lane"] == "buyer" else "See all build notes"
    links = "\n".join(
        f'                    <li><a class="home-link" href="{post_path(other)}">{direction}: {escape(other["title"])} <span aria-hidden="true">↗</span></a></li>'
        for direction, other in neighbours)
    tag_names = [tag.strip() for tag in post.get("tags", "").split(",") if tag.strip()]
    tags = "".join(f"<li>{escape(tag)}</li>" for tag in tag_names)
    tags_list = f'                    <ul class="site-meta" aria-label="Topics">{tags}</ul>\n' if tags else ""
    # Wide tables stay within the reading column without clipping.
    content = post["body"].replace("<table>", '<div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table>')
    content = content.replace("</table>", "</table></div>")
    if post["lane"] == "buyer":
        cta_title = "Need help with this?"
        cta_copy = (
            "Beben Design helps businesses with branding, websites, photography and "
            "practical business systems. Tell us what you are working on and we can "
            "talk it through."
        )
        cta_links = (
            '<a class="home-button home-button-primary" href="/contact/">Start a conversation <span aria-hidden="true">↗</span></a>'
            '<a class="home-link" href="/services/">Explore our services <span aria-hidden="true">↗</span></a>'
        )
    else:
        cta_title = "Building something similar?"
        cta_copy = (
            "Beben Design works with developers and product teams on UX research, "
            "interface design and design systems."
        )
        cta_links = (
            '<a class="home-button home-button-primary" href="/contact/">Start a conversation <span aria-hidden="true">↗</span></a>'
            '<a class="home-link" href="/developers/">For developers <span aria-hidden="true">↗</span></a>'
        )
    cta = f"""        <section class="site-band site-band--soft">
            <div class="home-wrap site-topic">
                <div><p class="home-label">Work with Beben</p><h2>{cta_title}</h2></div>
                <div class="site-copy"><p>{cta_copy}</p><div class="site-actions">{cta_links}</div></div>
            </div>
        </section>"""
    body = f"""        <section class="site-hero">
            <div class="home-wrap">
                <a class="home-link" href="{back}">← Journal</a>
                <p class="home-label">{lane}</p>
                <h1>{title}</h1>
                <p>{escape(post["description"])}</p>
                <div class="site-meta">{post_byline(post)}</div>
{figure}            </div>
        </section>
        <section class="site-band">
            <div class="home-wrap">
                <div class="site-prose site-copy">
{indent(content, " " * 20)}
                </div>
{tags_list}            </div>
        </section>
{cta}
        <section class="site-band site-band--soft">
            <div class="home-wrap">
                <h2>More from the Journal.</h2>
                <ul class="site-list">
{links}
                    <li><a class="home-link" href="{back}">{back_label} <span aria-hidden="true">↗</span></a></li>
                </ul>
            </div>
        </section>"""
    article_id = SITE + path + "#article"
    article = {
        "@type": "BlogPosting",
        "@id": article_id,
        "headline": post["title"],
        "description": post["description"],
        "datePublished": str(post["published"]),
        "dateModified": str(post["published"]),
        "url": SITE + path,
        "mainEntityOfPage": {"@id": SITE + path + "#webpage"},
        "author": {"@id": PERSON_ID},
        "publisher": {"@id": ORG_ID},
        "isPartOf": {"@id": WEBSITE_ID},
        "inLanguage": "en",
    }
    # Social apps (WhatsApp, LinkedIn, X, Facebook) don't show SVG previews,
    # so a post with an SVG hero needs a raster share_image (1200x630).
    share = post.get("share_image") or image
    if share.lower().endswith(".svg"):
        sys.exit(f"{post['source']}: add a JPG/PNG/WebP share_image; social apps can't show SVG")
    if share:
        article["image"] = SITE + share
    if tag_names:
        article["keywords"] = tag_names
    write(OUT / post["slug"] / "index.html", render_page(
        path, title_tag, post["description"], body,
        current="/journal/", image=share, image_alt=alt, article=True,
        image_width=1200 if share != image else width, image_height=630 if share != image else height,
        extra_head=FEED_LINK,
        schema_extra=[article],
        schema_main_entity={"@id": article_id},
        breadcrumb_name=post["title"],
        breadcrumb_parent=("Journal", "/journal/"),
        authoring_source=post["source"],
    ))


def article_rows(posts):
    return "\n".join(f"""                    <article data-reveal>
                        <p class="home-label">{escape(post.get("category", "Running a business online" if post["lane"] == "buyer" else "Engineering"))}</p>
                        <h3><a href="{post_path(post)}">{escape(post["title"])}</a></h3>
                        <p>{escape(post["description"])}</p>
                        <div class="site-meta">{post_byline(post)}</div>
                        <a class="home-link" href="{post_path(post)}" aria-label="Read: {escape(post["title"])}">Read article <span aria-hidden="true">↗</span></a>
                    </article>""" for post in posts)


def build_index(buyer, build):
    body = f"""        <section class="site-hero">
            <div class="home-wrap"><p class="home-label">Journal</p><h1>Notes from an independent studio.</h1>
                <p>Observations, practical advice, lessons from projects and thoughts on design, business and technology. Written for people building things of their own.</p>
                <a class="home-link" href="/journal/feed.xml">Follow via RSS <span aria-hidden="true">↗</span></a>
            </div>
        </section>
        <section class="site-band site-band--soft" id="articles">
            <div class="home-wrap site-topic">
                <div><p class="home-label">Practical advice</p><h2>For business owners.</h2><p>Running a business online, design and identity, photography, and everyday business technology.</p></div>
                <div class="site-list">
{article_rows(buyer)}
                </div>
            </div>
        </section>
        <section class="site-band" id="build-notes">
            <div class="home-wrap site-topic">
                <div><p class="home-label">From Beben Labs</p><h2>Build notes.</h2><p>Engineering decisions and lessons from independent projects.</p><a class="home-link" href="/labs/">Explore Beben Labs <span aria-hidden="true">↗</span></a></div>
                <div class="site-list">
{article_rows(build)}
                </div>
            </div>
        </section>
        <section class="site-band site-tail site-band--soft">
            <div class="home-wrap"><h2>Have something you'd like us to explore?</h2><p>If there's a question about design, websites or business technology you've never had answered properly, we'd like to hear it.</p><div class="site-actions"><a class="home-button home-button-primary" href="/contact/">Send us a question <span aria-hidden="true">↗</span></a></div></div>
        </section>"""
    posts = sorted(buyer + build, key=lambda post: (post["published"], post["slug"]), reverse=True)
    item_list = {
        "@type": "ItemList",
        "@id": SITE + "/journal/#articles",
        "name": "Beben Design Journal articles",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": position,
                "name": post["title"],
                "url": SITE + post_path(post),
            }
            for position, post in enumerate(posts, 1)
        ],
    }
    blog = {
        "@type": "Blog",
        "@id": SITE + "/journal/#blog",
        "name": "Beben Design Journal",
        "description": DESCRIPTION,
        "url": SITE + "/journal/",
        "publisher": {"@id": ORG_ID},
        "isPartOf": {"@id": WEBSITE_ID},
        "blogPost": [
            {
                "@type": "BlogPosting",
                "@id": SITE + post_path(post) + "#article",
                "headline": post["title"],
                "url": SITE + post_path(post),
                "datePublished": str(post["published"]),
            }
            for post in posts
        ],
    }
    write(OUT / "index.html", render_page(
        "/journal/", "Journal — Beben Design", DESCRIPTION, body,
        extra_head=FEED_LINK, authoring_source="scripts/build_blog.py",
        schema_type="CollectionPage",
        schema_extra=[blog, item_list],
        schema_main_entity={"@id": item_list["@id"]},
        breadcrumb_name="Journal",
    ))


def build_feed(posts, folder):
    items = []
    for post in posts:
        timestamp = (post["published"] - date(1970, 1, 1)).days * 86400
        guid = (f"/blog/{post['slug']}/" if post["slug"] in LEGACY_SLUGS else post_path(post))
        items.append(f"""    <item>
      <title>{escape(post["title"])}</title>
      <link>{SITE}{post_path(post)}</link>
      <guid>{SITE}{guid}</guid>
      <pubDate>{formatdate(timestamp, usegmt=True)}</pubDate>
      <description>{escape(post["description"])}</description>
    </item>""")
    write(folder / "feed.xml", f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Beben Design Journal</title>
    <link>{SITE}/journal/</link>
    <atom:link href="{SITE}/{folder.name}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>{DESCRIPTION}</description>
    <language>en</language>
{chr(10).join(items)}
  </channel>
</rss>
""")


def update_sitemap(posts):
    path = DOCS / "sitemap.xml"
    start, end = "<!-- blog:start (managed by scripts/build_blog.py) -->", "<!-- blog:end -->"
    entries = [f"  <url><loc>{SITE}/journal/</loc><lastmod>{max(post['published'] for post in posts)}</lastmod></url>"]
    entries += [f"  <url><loc>{SITE}{post_path(post)}</loc><lastmod>{post['published']}</lastmod></url>" for post in posts]
    block = start + "\n" + "\n".join(entries) + "\n  " + end
    sitemap, count = re.subn(re.escape(start) + r".*?" + re.escape(end), lambda _: block, path.read_text(encoding="utf-8"), flags=re.S)
    if count != 1:
        sys.exit("docs/sitemap.xml: expected one Journal block")
    write(path, sitemap)


def main():
    posts = load_posts()
    if not posts:
        sys.exit("No publishable posts in content/blog/")
    buyer = [post for post in posts if post["lane"] == "buyer"]
    build = [post for post in posts if post["lane"] == "build"]
    for lane in (buyer, build):
        for index, post in enumerate(lane):
            neighbours = []
            if index:
                neighbours.append(("Newer", lane[index - 1]))
            if index + 1 < len(lane):
                neighbours.append(("Older", lane[index + 1]))
            render_post(post, neighbours)
            if post["slug"] in LEGACY_SLUGS:
                redirect(LEGACY / post["slug"] / "index.html", post_path(post))
    redirect(LEGACY / "index.html", "/journal/")
    build_index(buyer, build)
    build_feed(posts, OUT)
    build_feed(posts, LEGACY)
    update_sitemap(posts)
    for directory in sorted(OUT.iterdir()):
        if directory.is_dir() and all(directory.name != post["slug"] for post in posts):
            print(f"WARNING: {directory.relative_to(ROOT)} has no published source")
    print(f"Built {len(posts)} Journal posts, legacy redirects and both RSS feeds.")


if __name__ == "__main__":
    main()
