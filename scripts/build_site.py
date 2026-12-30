#!/usr/bin/env python3
"""Build the 2027 studio pages; GitHub Pages still serves plain HTML from docs/."""

import re
from html import unescape

from site_shell import DOCS, ORG_ID, PERSON_ID, ROOT, SITE, redirect, render_page, write

FAQ_RE = re.compile(
    r"<details[^>]*>\s*<summary>(.*?)</summary>\s*<p>(.*?)</p>\s*</details>",
    re.S,
)


def text_of(markup):
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", markup))).strip()


def faq_node(body):
    items = FAQ_RE.findall(body)
    if not items:
        return None
    return {
        "@type": "FAQPage",
        "@id": SITE + "/services/#faq",
        "mainEntity": [
            {
                "@type": "Question",
                "name": text_of(question),
                "acceptedAnswer": {"@type": "Answer", "text": text_of(answer)},
            }
            for question, answer in items
        ],
    }

CONTENT = ROOT / "content" / "site"
# Short breadcrumb names where the <title> carries search words.
BREADCRUMBS = {"services": "Services & Pricing", "work": "Our Work",
               "about": "About Beben Design", "contact": "Contact Beben Design"}

PAGES = {
    "work": ("Our Work: Websites & Branding in Kenya — Beben Design", "Explore selected branding, website, photography and digital product projects by Beben Design, an independent studio in Nairobi, Kenya."),
    "services": ("Website Packages & Prices in Nairobi — Beben Design", "Branding, website design, commercial photography and digital foundations from Beben Design in Nairobi, Kenya. Website packages start from $250."),
    "systems": ("Custom Business Systems — Beben Design", "Practical digital tools for inventory, customer management, bookings, business records and everyday operations, built by Beben Design in Nairobi, Kenya."),
    "about": ("About Luis Howin Maina, Web Designer in Nairobi", "Meet founder Luis Howin Maina and discover the principles, curiosity and craftsmanship behind Beben Design, an independent studio in Nairobi, Kenya."),
    "contact": ("Contact Beben Design, a Web Design Studio in Nairobi", "Get in touch with Beben Design in Nairobi to discuss branding, websites, photography or custom digital business tools. Projects begin with a conversation."),
    "developers": ("Design Partnerships for Developers — Beben Design", "UX research, product design, interface design and design systems for independent developers and software teams, from Beben Design in Nairobi."),
    "labs": ("Beben Labs — Experiments, Tools & Independent Projects", "Explore independent software, experiments, digital tools, games and technical research from Beben Design, an independent studio in Nairobi, Kenya."),
    "privacy": ("Privacy Policy — Beben Design", "How Beben Design handles personal information, including project enquiries, optional analytics and the Sprite chat assistant."),
    "terms": ("Website Terms — Beben Design", "Terms for using the Beben Design website, its portfolio and its publicly available resources, including downloadable tools."),
    "credits": ("Credits — Beben Design", "Typefaces, tools, licences and people behind the Beben Design website, including fonts, software and the images used across the site."),
    "404": ("Page Not Found — Beben Design", "Find your way back to the Beben Design website."),
    "shop": ("Shop Archive — Beben Design", "An update on the former Beben Design shop and waitlist."),
    "new-home": ("Domain Move Archive — Beben Design", "Beben Design's current website is bebendesign.com."),
    "work/nanyuki-country-home": ("Nanyuki Country Home — Beben Design", "Photography and a dedicated website for a private holiday home in Nanyuki, near Mount Kenya, created by Beben Design for the owners.", "/assets/images/projects/nanyuki-country-home-cover.webp"),
    "work/frontier-moto": ("Frontier Moto — Beben Design", "A digital identity and website for a motorcycle knowledge, equipment and support hub for riders in East Africa, created by Beben Design.", "/assets/images/projects/frontier-moto-website.webp"),
    "work/neopolaris": ("Neopolaris — Beben Design", "A responsive website and digital brand presence for Neopolaris, a technology startup in Nairobi, created by Beben Design.", "/assets/images/neopolaris-logo.jpg"),
    "sprite": ("Sprite — Beben Labs", "Sprite is a lightweight conversational guide to the Beben Design site, built by Beben Labs to answer questions in the browser.", "/assets/images/projects/sprite-cover.webp"),
    "beben-arcade": ("Arcadia — Beben Labs", "The design and engineering behind Arcadia, Beben's installable collection of offline browser games, with no ads and no account required.", "/assets/images/projects/arcadia-cover.webp"),
    "codex": ("Corpus — Beben Labs", "Corpus is a portable offline reference library built on plain SQLite and local search. Browse and search large archives without a server or account.", "/assets/images/projects/corpus-cover.webp"),
    "essential-watch": ("Essential Watch — Beben Labs", "A repairable everyday watch design and a browser emulator, developed in the open by Beben Design as an independent hardware project.", "/assets/images/projects/essential-watch-cover.webp"),
    "rev-log": ("Rev Log — Beben Labs", "Rev Log is an open-format motorcycle telemetry project from Beben Design, focused on helping riders understand and track their progress over time.", "/assets/images/projects/rev-log-cover.webp"),
    "kilimo-pal": ("Kilimo Pal — Beben Labs", "An early concept for modular farm planning and record-keeping tools.", "/assets/images/projects/kilimo-pal-cover.webp"),
}
LEGAL = {"privacy", "terms", "credits"}
UNLISTED = {"shop", "new-home", "kilimo-pal", "404"}
IMAGE_ALTS = {
    "work/nanyuki-country-home": "The living room at Nanyuki Country Home, photographed by Beben Design.",
    "work/frontier-moto": "The Frontier Moto homepage with a motorcyclist on a winding road.",
    "work/neopolaris": "The Neopolaris wordmark and visual identity.",
    "sprite": "Cover artwork for Sprite, the Beben Design site guide.",
    "beben-arcade": "Cover artwork for Arcadia, Beben's collection of offline browser games.",
    "codex": "Cover artwork for Corpus, a portable offline reference library.",
    "essential-watch": "Concept artwork for the Essential Watch project.",
    "rev-log": "Cover artwork for the Rev Log motorcycle telemetry project.",
    "kilimo-pal": "Concept artwork for Kilimo Pal.",
}

IMAGE_SIZES = {
    "work/nanyuki-country-home": (1600, 900),
    "work/frontier-moto": (1600, 962),
    "work/neopolaris": (900, 500),
    "sprite": (1600, 1067),
    "beben-arcade": (1600, 900),
    "codex": (1600, 678),
    "essential-watch": (1600, 900),
    "rev-log": (1200, 675),
    "kilimo-pal": (1280, 720),
}

ALIASES = {
    "business-intelligence": "/systems/",
    "legal": "/terms/",
    "services/brand-identity": "/services/#brand-identity",
    "services/digital-strategy": "/services/#digital-foundations",
    "services/how-we-work": "/services/#process",
    "services/migration-rebuild": "/services/#websites",
    "services/ui-design": "/developers/#product-ux",
    "services/ux-research": "/developers/#ux-research",
    "services/website-audit": "/services/#websites",
}


def service_nodes():
    services = [
        ("brand-identity", "Brand identity",
         "Logo design, visual identity, brand guidelines and digital assets that keep a business recognisable."),
        ("websites", "Website design and development",
         "Responsive business, hospitality and organisation websites with clear enquiry flows and search foundations."),
        ("photography", "Commercial photography",
         "Interior, product, portrait, workplace and automotive photography for websites, campaigns and print."),
        ("digital-foundations", "Digital foundations",
         "Domains, professional email, analytics, search indexing and Google Business Profile setup."),
        ("product-ux", "Product and interface design",
         "UX research, product design, interface design and design systems for independent developers and software teams."),
    ]
    offers = [
        ("Foundation", "250", "For new and independent businesses finding their feet."),
        ("Studio", "580", "For growing businesses ready for a more complete identity and website."),
        ("Signature", "1600", "For established businesses with ambitious plans."),
    ]
    nodes = []
    for slug, name, description in services:
        node = {
            "@type": "Service",
            "@id": f"{SITE}/services/#{slug}",
            "name": name,
            "description": description,
            "url": f"{SITE}/services/#{slug}",
            "provider": {"@id": ORG_ID},
            "areaServed": [
                {"@type": "City", "name": "Nairobi"},
                {"@type": "Country", "name": "Kenya"},
            ],
        }
        if slug == "websites":
            node["offers"] = [
                {
                    "@type": "Offer",
                    "name": f"{package} website package",
                    "price": price,
                    "priceCurrency": "USD",
                    "description": summary,
                    "url": f"{SITE}/services/#packages",
                }
                for package, price, summary in offers
            ]
        nodes.append(node)
    return nodes


def work_item_list():
    projects = [
        ("Nanyuki Country Home", "/work/nanyuki-country-home/"),
        ("Frontier Moto", "/work/frontier-moto/"),
        ("Neopolaris", "/work/neopolaris/"),
        ("Sprite", "/sprite/"),
    ]
    return {
        "@type": "ItemList",
        "@id": f"{SITE}/work/#projects",
        "name": "Beben Design work",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": position,
                "name": name,
                "url": f"{SITE}{path}",
            }
            for position, (name, path) in enumerate(projects, 1)
        ],
    }


def page_schema(slug):
    if slug == "services":
        return {"type": "WebPage", "extra": service_nodes()}
    if slug == "about":
        return {"type": "AboutPage", "main": {"@id": PERSON_ID}}
    if slug == "contact":
        return {"type": "ContactPage"}
    if slug == "work":
        item_list = work_item_list()
        return {
            "type": "CollectionPage",
            "extra": [item_list],
            "main": {"@id": item_list["@id"]},
        }
    if slug == "labs":
        return {"type": "CollectionPage"}
    return {"type": "WebPage"}


def build_page(slug, tools_html="", schema_extra=None, schema_main_entity=None):
    title, description, *images = PAGES[slug]
    source = CONTENT / f"{slug}.html"
    path = f"/{slug}/" if slug != "404" else "/404.html"
    output = DOCS / slug / "index.html" if slug != "404" else DOCS / "404.html"
    body = source.read_text(encoding="utf-8")
    scripts = ""
    if slug in {"work", "contact"}:
        scripts = f'    <script src="/assets/JS/{slug}.js?v=9.4"></script>\n'
    if slug == "labs":
        body = body.replace("<!-- tool cards -->", tools_html)
    schema = page_schema(slug)
    extra = list(schema.get("extra") or [])
    if slug == "services":
        faq = faq_node(body)
        if faq:
            extra.append(faq)
    if schema_extra:
        extra.extend(schema_extra)
    image_width, image_height = IMAGE_SIZES.get(slug, (1200, 630))
    return write(output, render_page(
        path, title, description, body,
        image=images[0] if images else "",
        image_alt=IMAGE_ALTS.get(slug, ""),
        image_width=image_width, image_height=image_height,
        current="/work/" if slug.startswith("work/") else "",
        page_class="legal-page" if slug in LEGAL else "",
        noindex=slug in UNLISTED,
        scripts=scripts,
        authoring_source=source.relative_to(ROOT),
        schema_type=schema["type"],
        schema_extra=extra or None,
        schema_main_entity=schema.get("main") or schema_main_entity,
        breadcrumb_name=BREADCRUMBS.get(slug, title.split(" — ")[0]),
        breadcrumb_parent=("Work", "/work/") if slug.startswith("work/") else None,
        omit_canonical=slug == "404",
    ))


def main():
    from build_tools import collection_html, load_registry

    tools_html = collection_html(load_registry())
    for slug in PAGES:
        build_page(slug, tools_html)
    for old, new in ALIASES.items():
        redirect(DOCS / old / "index.html", new)
    print(f"Built {len(PAGES)} studio pages and {len(ALIASES)} compatibility pages.")


if __name__ == "__main__":
    main()
