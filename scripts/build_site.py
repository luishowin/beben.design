#!/usr/bin/env python3
"""Build the 2027 studio pages; GitHub Pages still serves plain HTML from docs/."""

from site_shell import DOCS, ROOT, redirect, render_page, write

CONTENT = ROOT / "content" / "site"
PAGES = {
    "work": ("Our Work — Beben Design", "Explore selected branding, website, photography and digital product projects by Beben Design."),
    "services": ("Services & Pricing — Beben Design", "Thoughtful branding, website design, commercial photography and digital business setup. Website packages starting from $250."),
    "systems": ("Custom Business Systems — Beben Design", "Practical digital tools for inventory, customer management, bookings, business records and everyday operations."),
    "about": ("About Beben Design — Independent Creative Studio", "Meet the founder and discover the principles, curiosity and craftsmanship behind Beben Design."),
    "contact": ("Contact Beben Design — Let's Discuss Your Business", "Get in touch with Beben Design to discuss branding, websites, photography or custom digital business tools."),
    "developers": ("Design Partnerships for Developers — Beben Design", "UX research, product design, interface design and design systems for independent developers and software teams."),
    "labs": ("Beben Labs — Experiments, Tools & Independent Projects", "Explore independent software, experiments, digital tools, games and technical research from Beben Design."),
    "privacy": ("Privacy Policy — Beben Design", "How Beben Design handles personal information, including project enquiries, optional analytics and the Sprite chat assistant."),
    "terms": ("Website Terms — Beben Design", "Terms for using the Beben Design website, its portfolio and its publicly available resources."),
    "credits": ("Credits — Beben Design", "Typefaces, tools, licences and people behind the Beben Design website."),
    "404": ("Page Not Found — Beben Design", "Find your way back to the Beben Design website."),
    "shop": ("Shop Archive — Beben Design", "An update on the former Beben Design shop and waitlist."),
    "new-home": ("Domain Move Archive — Beben Design", "Beben Design's current website is bebendesign.com."),
    "work/nanyuki-country-home": ("Nanyuki Country Home — Beben Design", "Photography and a dedicated website for a private holiday home in Nanyuki.", "/assets/images/projects/nanyuki-country-home-cover.webp"),
    "work/frontier-moto": ("Frontier Moto — Beben Design", "A digital identity and website for a motorcycle knowledge, equipment and support hub in East Africa.", "/assets/images/projects/frontier-moto-website.webp"),
    "work/neopolaris": ("Neopolaris — Beben Design", "A website and brand presence for a Nairobi startup.", "/assets/images/neopolaris-logo.jpg"),
    "work/hernext-network": ("HerNext Network — Beben Design", "An accessible website and digital identity for HerNext Network."),
    "sprite": ("Sprite — Beben Labs", "A lightweight conversational guide to the Beben Design site.", "/assets/images/projects/sprite-cover.webp"),
    "beben-arcade": ("Arcadia — Beben Labs", "The design and engineering behind Arcadia, Beben's installable collection of offline games.", "/assets/images/projects/arcadia-cover.webp"),
    "codex": ("Corpus — Beben Labs", "A portable offline reference library, built on standard formats and local search.", "/assets/images/projects/corpus-cover.webp"),
    "essential-watch": ("Essential Watch — Beben Labs", "A repairable everyday watch design and a browser emulator, developed in the open.", "/assets/images/projects/essential-watch-cover.webp"),
    "rev-log": ("Rev Log — Beben Labs", "An open-format motorcycle telemetry project focused on rider progression.", "/assets/images/projects/rev-log-cover.webp"),
    "kilimo-pal": ("Kilimo Pal — Beben Labs", "An early concept for modular farm planning and record-keeping tools.", "/assets/images/projects/kilimo-pal-cover.webp"),
}
LEGAL = {"privacy", "terms", "credits"}
UNLISTED = {"shop", "new-home", "kilimo-pal", "404"}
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


def build_page(slug, tools_html=""):
    title, description, *images = PAGES[slug]
    source = CONTENT / f"{slug}.html"
    path = f"/{slug}/" if slug != "404" else "/404.html"
    output = DOCS / slug / "index.html" if slug != "404" else DOCS / "404.html"
    body = source.read_text(encoding="utf-8")
    scripts = ""
    if slug in {"work", "contact"}:
        scripts = f'    <script src="/assets/JS/{slug}.js?v=9.0"></script>\n'
    if slug == "labs":
        body = body.replace("<!-- tool cards -->", tools_html)
    return write(output, render_page(
        path, title, description, body,
        image=images[0] if images else "",
        current="/work/" if slug.startswith("work/") else "",
        page_class="legal-page" if slug in LEGAL else "",
        noindex=slug in UNLISTED,
        scripts=scripts,
        authoring_source=source.relative_to(ROOT),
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
