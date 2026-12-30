# bebendesign.com

Source for [bebendesign.com](https://bebendesign.com), the site of Beben Design, a
founder-led creative and technology studio in Westlands, Nairobi. GitHub Pages
serves the checked-in static HTML/CSS/JS from `docs/`.

## 2027 site: edit and preview

- Homepage and shared header/footer: `docs/index.html`.
- Studio page bodies: `content/site/`; render with `python3 scripts/build_site.py`.
- Journal posts: `content/blog/`; render with `python3 scripts/build_blog.py`
  (requires `markdown`). Journal lives at `/journal/`; old post URLs and the
  Blog RSS address still work.
- Search dates: when a studio page's content changes, update its `<lastmod>` in
  `docs/sitemap.xml`. Labs tools and Journal posts get their dates from the build.
- Share images: social apps can't show SVG, so a post with an SVG hero also needs a
  1200×630 JPG `share_image` in its front matter (the build stops without one).
- Labs registry and offline tools: `content/tools.json` and `content/tools/`;
  render with `python3 scripts/build_tools.py`.
- Preview: `python3 -m http.server 8123 --directory docs`. Check links with
  `python3 scripts/build_status.py --check`, visitor copy with
  `python3 scripts/check_voice.py`, and consent with `node scripts/test_analytics.mjs`.

Photo and project details should come from real, approved work. Website terms
are at `/terms/`; the draft client engagement terms stay outside `docs/`.
See [PROJECT-STATE.md](PROJECT-STATE.md) for the Sprite follow-up and launch details.

## Production domain

The current website is **https://bebendesign.com**. The GitHub repository
remains `luishowin/beben.design`; email stays `hello.beben.design@gmail.com`,
and existing social handles are unchanged.

- **Hosting:** GitHub Pages, publishing `main` → `/docs`. Both `CNAME` files
  contain `bebendesign.com`. Enable **Enforce HTTPS** in repository Settings →
  Pages once GitHub's certificate is ready.
- **DNS:** Cloudflare. Apex (`@`) A records point to `185.199.108.153`,
  `185.199.109.153`, `185.199.110.153`, and `185.199.111.153`; `www` is a
  CNAME to `luishowin.github.io`. Keep these records **DNS only** for GitHub
  certificate provisioning.
- **Search:** the new Search Console property is verified through Cloudflare.
  Submit `https://bebendesign.com/sitemap.xml` after publishing this migration.
- **Sprite:** redeploy `cloudflare-worker/sprite-proxy.js` to the existing
  Worker separately; GitHub pushes do not deploy Worker code. It allows the
  new apex and `www` origins and fetches `https://bebendesign.com/sprite.md`.
  See [Worker deployment notes](cloudflare-worker/README.md).
- **Contact form:** update Formspree's allowed-domain settings to
  `bebendesign.com` and `www.bebendesign.com` if both are used.
- **Analytics:** GA4 `G-RN3XPCCE2S` is integrated directly in the shared
  `docs/assets/JS/index.js`, not through GTM. Basic consent means no Google
  script or analytics requests before opt-in. Visitors can accept/reject in
  the panel and withdraw via **Analytics preferences** in the footer.
  Choices expire after 180 days; withdrawal disables GA, clears its
  first-party cookies and reloads. Only `bebendesign.com` and
  `www.bebendesign.com` send analytics. Offline tools, games, redirect stubs
  and client previews do not load the shared analytics code.
  The integration strips query strings/fragments from page URLs and referrers,
  disables advertising storage/personalisation and Google Signals, and sets
  a 180-day cookie lifetime. Do not also install `GTM-MJX8VVJW` with GA4
  targeting the same property, or visits may be counted twice.
  In GA4 Admin, set the existing web stream URL to the new domain, review
  retention settings and disable unwanted enhanced measurement (especially
  form interactions, site search and browser-history page changes). Never
  send contact form values or chat text to Analytics. Verify consented
  traffic in Realtime after publishing; rejecting visitors will not appear.
- **Old domain:** `beben.design` expired on 25 November 2026 and is being
  retired. External profiles and client-site credits should point to
  `bebendesign.com`; links to the old domain will stop resolving once it drops.

Canonical URLs, structured data, social metadata, feeds, robots and sitemap
URLs use the new domain. The blog/tool generators and their templates must
keep using it too; do not rename the repository or replace email/social
handles when updating domain references.

The shared JSON-LD graph lives in `scripts/site_shell.py`; page-specific
nodes are added in `scripts/build_site.py`, `scripts/build_blog.py` and
`scripts/build_tools.py`. When adding an indexable page, add it to
`docs/sitemap.xml` as well; `/games/` is maintained by hand.

### Analytics checks

Run `node scripts/test_analytics.mjs` for the dependency-free, mocked consent
tests. Run `python3 scripts/build_status.py --check` to report site measurements
and check for broken internal links, and `python3 scripts/check_facts.py` to check
shared facts. The static analytics/cookie-access figures describe source
integrations, not visitor counts or the number of cookies Google sets.
Live collection must be checked in GA4 Realtime after deploying and accepting
analytics on the production domain.

## Structure

```
docs/                  the published site
  index.html           homepage
  services/ systems/ work/ about/ contact/   studio pages
  developers/ labs/    design partnerships and independent projects
  shop/ new-home/      unlisted archives
  work/<project>/     client case studies
  sprite/ beben-arcade/ codex/ rev-log/ kilimo-pal/ essential-watch/
                       independent project pages
  journal/             generated articles, index and RSS feed
  blog/ legal/ business-intelligence/ tools/  legacy routes
  terms/ privacy/ credits/ 404.html           support pages
  qr-code-generator/ contrast-grid/ character-counter/ dither-machine/
                       GENERATED tool pages (never hand-edit; see Labs)
  games/               ARCADIA by BEBEN DESIGN — standalone offline PWA, 22 games (see The arcade)
  redoubt/ kemmy-spa-concierge-preview/    client previews (intentionally standalone)
  assets/css/          shared foundations (index.css), homepage and chrome (home.css),
                       and interior page layouts (site.css)
  assets/fonts/        self-hosted WOFF2 and OFL licences
  assets/css/sprite.css + assets/JS/sprite.js   the Sprite chat widget (vendored from github.com/luishowin/sprite)
  assets/JS/index.js   theme, menu, reveal animation and analytics consent
 content/site/          studio page bodies (rendered by scripts/build_site.py)
 content/blog/          Journal posts in Markdown
content/tools.json + content/tools/    tool registry and per-tool sources (the SOURCE)
 scripts/build_blog.py  renders content/blog/ into docs/journal/
scripts/build_tools.py renders content/tools/ into docs/<slug>/ (see Labs)
cloudflare-worker/     Sprite's LLM proxy (deploys to Cloudflare, NOT part of the site)
legal-draft/           drafted Terms of Engagement, parked OUTSIDE docs/ so nothing
                       unreviewed is served. See legal-review.md
legal-review.md        what a Kenyan advocate needs to look at, and why
briefs/                local copy decks and manuscripts; git-ignored and outside docs/,
                       so they are never committed or served
scripts/build_site.py  renders content/site/ into docs/<slug>/ with the shared chrome
scripts/site_shell.py  shared <head>, header, footer and JSON-LD for generated pages
scripts/build_status.py site measurements and the internal link checker (--check)
scripts/check_voice.py checks copy against the voice zoning (see Voice)
scripts/check_facts.py checks that repeated facts (prices, address...) agree
scripts/find_unused_assets.py lists files under docs/ nothing references
scripts/make_arcade_icons.py, subset_arcade_font.py, remove_icon_bg.py
                       one-off asset generators for the arcade (see The arcade)
scripts/assets/        source artwork for those generators (not served)
scripts/test_analytics.mjs  mocked consent tests for the analytics code
PROJECT-STATE.md       where this revision stands, what is left, what needs the owner
```

## Design system

- **Type:** Cormorant Garamond for editorial headings, Inter for body copy,
  IBM Plex Mono for labels, and Old Standard TT for legal headings.
- **Layout:** `.home-wrap` sets the editorial width and gutters. Interior pages
  use `.site-band`, `.site-topic` and `.site-grid` from `site.css`.
- **Animation:** the shared observer reveals `[data-reveal]` once. Use
  `data-reveal="follow"` for a supporting element and respect reduced motion.
- **Theme and chrome:** dark is the default. The footer toggle (sun and moon
  icons from `assets/icons/`) saves `beben-theme`; only a saved `light` switches
  the page to light, so a missing or unknown value means dark. The pre-paint
  script in `docs/index.html`, `scripts/site_shell.py` and
  `scripts/templates/tool.html` all follow that rule; keep them in step.
  Shared navigation, footer and assets come from `docs/index.html`.
  The standalone tool template uses similar colours with its own compact chrome.
- **Navbar:** translucent and blurred where `backdrop-filter` is supported. The
  blur sits on `.home-header::before`, not on the header itself: a
  `backdrop-filter` on the header would become the containing block for the
  fixed mobile menu sheet and squash it into the header bar. Mobile menu links
  are 1.25rem with a 60px tap height.
- **Homepage set pieces** (all in `home.css`, all with reduced-motion fallbacks):
  - *Pill pile* under "Your business is better than it looks online."
    (`.home-pills`). Each pill and dot is placed with inline `--x`, `--y`,
    `--r` (rotation) and `--d` (drop delay) custom properties. Sizes use
    container query units (`cqi`), so the whole pile scales with its box, and
    it drops in when `[data-reveal]` turns visible. The pills are decorative
    (`aria-hidden`); the heading and copy carry the meaning.
  - *Lime highlighter* on "show up properly" (`mark.home-highlight`), swept in
    by animating `background-size`. In dark mode the marked text turns near
    black as the lime arrives so it stays readable.
  - *Cogwheel* behind "Tell us what you're building" (`.home-closing-cog`).
    The shape is `assets/images/cogwheel.svg` used as a CSS `mask`, so its
    colour comes from the theme (a grey just lighter than the panel), not
    from the SVG's own stroke. The axle sits 50px past the panel's right
    edge; one turn takes 150s.
  - *Design-table illustration* (`.home-closing-art`,
    `assets/images/design-table-team.webp`) sits on the bottom edge of the
    closing panel through a negative bottom margin that matches the panel's
    padding.
- **Contact hero spiral:** an inline SVG in `content/site/contact.html`
  (`.site-spiral`, styles in `site.css`). The path is an Archimedean spiral
  from the top-left corner built from cubic Bézier segments (about 7 KB;
  a point-by-point polyline was 130 KB). `pathLength="1"` lets the CSS draw it
  with a dash offset, and `vector-effect: non-scaling-stroke` keeps the line
  thin at any size. Edit the page source, then run `build_site.py`.

## Journal

Posts are Markdown files in `content/blog/` rendered into `docs/journal/`.
The generator keeps the previous Blog addresses and RSS subscriptions working.

**To publish a post:**

1. Write `content/blog/YYYY-MM-DD-your-slug.md` with front matter between
   `---` fences: `title`, `description`, `date`, `lane` (required; `buyer`
   or `build`); `author`, `category`, `tags` (comma-separated), `hero_image`, `hero_alt`,
   `draft` (optional). Images go in `docs/assets/images/blog/your-slug/` and are
   referenced with root-absolute paths (`/assets/images/blog/your-slug/...`).
2. Run `python3 scripts/build_blog.py` (requires `markdown`). It writes the
   Journal pages and both RSS feeds, and updates the Journal block of the sitemap.
3. Review, commit, push. Done.

The Journal foregrounds advice for business owners. Engineering articles are
in the Build notes section, also linked from Labs.

## Labs

[bebendesign.com/labs](https://bebendesign.com/labs) is the collection: **Free
tools**, **Apps**, and **Experiments**. The promise on the page is exact and
load-bearing: every free tool is **one HTML file with zero external requests**,
so a downloaded copy works offline forever. Nothing may load from a CDN, and
no tool page may reference a relative path. `/tools/` is a redirect stub.

Tool pages are generated, on the same model as the blog. **Never hand-edit
`docs/<tool-slug>/index.html`** (the next build overwrites it).

```
content/tools.json              the registry: one entry per card
content/tools/<slug>/
  body.html                     inner markup of the tool column   (required)
  tool.css                      scoped styles                     (optional)
  tool.js                       the logic, an IIFE using Tool.*   (optional)
  vendor/*.js + vendor/*.txt    third-party libs + their licence  (optional)
scripts/templates/tool.html     the shared shell for every tool page
scripts/build_tools.py          the generator
```

**To add a tool:**

1. Add an entry to `content/tools.json`. `status: "soon"` keeps it off the
   grid and puts its name in the single "Next up" line; nothing else is
   needed yet.
2. When you build it, flip it to `status: "live"`, fill in `number`, `h1`,
   `lead`, `meta_title`, `meta_description`, and `specs`, then write
   `content/tools/<slug>/body.html` plus its `tool.css` and `tool.js`.
3. Run `py scripts/build_tools.py` (no dependencies). It renders the page and
   refreshes all four places the list is mirrored: the grid in
   `docs/labs/index.html`, the Labs block of `docs/sitemap.xml`, the
   `## Labs` section of `docs/llms.txt`, and `## The Labs` in
   `docs/sprite.md`. It warns about em dashes and stale folders.
4. Review, commit, push.

The shell provides the tokens (mirrored from `index.css`), nav, footer, theme
toggle, and a set of primitives so `tool.css` stays small: `.field-label`,
`.tool-input`, `.tool-textarea`, `.seg`/`.seg-btn`, `.frame`, `.btn-group`,
`.dropzone`, `.range-row`, `.hint`. It also exposes a `Tool` runtime:
`Tool.$`, `Tool.toast`, `Tool.copy`, `Tool.download`, `Tool.downloadBlob`,
`Tool.segmented`.

Three rules keep the offline promise honest:

1. **No external requests.** Vendor third-party code into
   `content/tools/<slug>/vendor/` with a `.txt` licence note beside it, which
   the generator inlines as a comment. Fonts are a first-party progressive
   enhancement: the shell links `/assets/fonts/fonts.css`, and a downloaded
   file that cannot reach it falls back to the system stacks rather than
   breaking.
2. **Absolute URLs only** in nav, footer, and meta. A relative `href` resolves
   against the user's Downloads folder once the file leaves the site.
3. **Keep the `execCommand` clipboard fallback.** A file opened over `file://`
   is not a secure context, so `navigator.clipboard` is unavailable there.

Nav, footer, or token changes on the site must be mirrored in
`scripts/templates/tool.html`, then rebuilt.

## Sprite (the chat widget)

`sprite.js` injects its own DOM, so a page only needs the two includes:

```html
<link rel="stylesheet" href="/assets/css/sprite.css?v=9.5">
<script src="/assets/JS/sprite.js?v=9.5"></script>
```

**Sprite's source of truth is now [github.com/luishowin/sprite](https://github.com/luishowin/sprite).**
The live playground is [luishowin.github.io/sprite](https://luishowin.github.io/sprite/).
The two files in `docs/assets` are vendored copies. Develop the face, motion and
chat in the standalone repo, then run its `tools/sync-to-site.sh` with this
folder and the next Sprite version. He is only here to help and guide: see
"The rule" in that repo's README. His offline answers live in `sprite.js` too,
so check them whenever services, pages or contact details change.
The repo includes the public playground, the Worker and the Figma references.

**Every shared asset carries a `?v=` cache buster.** Each file now has its own
version, and every page must use the same one for a given file. At the time of
writing: `index.css` 9.2, `index.js` 9.3, `site.css` 9.3, `sprite.css` and
`sprite.js` 9.5, and `home.css` 10.4. Bump a file's version whenever it changes,
or returning visitors keep a stale copy. `home.css`, `index.css`, `index.js` and
the Sprite pair are set in `docs/index.html`; `site.css` is set in
`scripts/site_shell.py`. The Sprite playground at `docs/dev/sprite/` is
hand-written, so bump it by hand too.

To check that each file has exactly one version in play:

```
grep -rhoE '(index|home|site|sprite)\.(css|js)\?v=[0-9.]+' docs scripts --include=*.html --include=*.py | sort | uniq -c
```

Studio pages and Journal posts take their versioned includes from
`docs/index.html`; rebuild them after changing the shared assets.

Sprite has two brains. Offline (default safety net): a built-in
pattern-matching engine. Live: `SPRITE_CONFIG.apiUrl` at the top of
`sprite.js` points to a Cloudflare Worker that forwards chats to Fireworks AI
with the site knowledge as its system prompt. The API key lives only in the
Worker, never in this repo. If the Worker fails, Sprite says once that his
reasoning is limited, shows an amber dot and answers from the built-in script
until the live replies return. Conversation history follows the visitor across pages via
sessionStorage, and links in replies are allowlisted to this site, WhatsApp,
mailto, and tel. Deploy steps: [cloudflare-worker/README.md](cloudflare-worker/README.md).

### Expressions and events

Sprite is an SVG rounded triangle with arms and legs, driven by
`SpriteEmotion`, a central controller with 38 expressions, priorities, temporary
and persistent expressions, blinking, idle looks, sleeping and reduced-motion
support.

Trigger a reaction from anywhere on the page:

```js
document.dispatchEvent(new CustomEvent('sprite:emotion', {
  detail: { emotion: 'excited', duration: 2200 }
}));
```

Or call the controller directly:

```js
SpriteChat.setEmotion('smug-proud', { duration: 3200 });
SpriteEmotion.wake();
SpriteEmotion.sleep();
```

The live Worker now returns `{ reply, emotion }`. If an older Worker is still
deployed, the widget falls back to a smile and keeps working.

The development playground is at `/dev/sprite/`. It is unlinked, `noindex`,
disallowed in `robots.txt`, and only reachable on localhost or with `?dev=1`.
It shows every expression, geometry sliders, animation playback, idle
timing and reduced-motion emulation.

### Voice output

The TTS button was removed on 5 November 2026. The browser speech-synthesis
code remains in `sprite.js` behind the scenes, but there is no UI control until
a good free voice model is chosen. Re-add the header button when that happens;
`toggleTTS()` is already guarded to no-op while the button is absent.

The chat area now fades into a soft blur at the top and bottom edges, but only
when there is content hidden beyond that edge.

## The arcade

[bebendesign.com/games](https://bebendesign.com/games) is **ARCADIA by BEBEN DESIGN**,
a self-contained installable PWA of 22 tiny offline games. It is intentionally
standalone: no `index.css`, no nav, no Sprite, no external fonts, and zero
references outside `/games/` so it runs fully offline once installed. It has
its own `manifest.webmanifest` and service worker (`docs/games/sw.js`, scope
`/games/`), separate from the main site.

- **Shared runtime.** `docs/games/arcade.js` (`window.Arcade`: settings/scores
  stores namespaced `beben-arcade-*`, an 8-bit Web Audio synth with
  `audio.jingle()`, haptics, top-bar chrome, `fitCanvas`, a fixed-timestep
  `loop` (240 Hz physics, so motion stays smooth on 75/90/120/144 Hz
  displays), `palette()`, `achievements`, `toggleCRT`) plus `arcade.css`. Each
  game has a `<slug>/index.html` that loads both. Void Dodger and Wave Rider
  also load `arcade-run.js` for steering input, drawing helpers and timed
  pickups. The game loop drives the timers so pausing preserves their duration.
- **Dark-only neon identity.** Tokens live in `arcade.css`: `--bg #000` and
  seven `--neon-*` accents. Every game owns one neon via a per-game `--accent`
  (set inline on `<html>` and through `Arcade.init({accent:'lime'})`), used for
  its card, in-game chrome, canvas art, and a game-over jingle. Game chrome
  stays dark. The optional backdrop around the playfield follows the device's
  appearance, with a skatepark in light mode and a moonlit savannah in dark
  mode. Arcadia uses its own settings store.
- **Game library.** All 22 games share a filterable grid. Random game picks
  from the visible cards. Play again links to the last game opened. The
  `super-hop/` path redirects to Safari Hop for existing bookmarks.
- **Controls.** The game bar has a back arrow, the score and buttons for
  sound, pause and settings. The pause panel repeats the controls on short
  screens. Players can adjust sound level, haptics, scanlines and the
  backdrop on their device. The game pauses when the window loses focus.
- **Rendering.** Resizing and rotating the screen preserve canvas world
  coordinates. Input positions map through the displayed canvas rectangle.
  Turn-based boards can stop repainting while waiting for input.
- **Pixel display font.** `docs/games/fonts/press-start-2p.woff2` is a ~5KB OFL
  subset (uppercase glyphs only, so always pair it with
  `text-transform: uppercase`). Rebuild it with `py scripts/subset_arcade_font.py`
  (needs `pip install fonttools brotli`). Body text stays system mono.
- **Extras.** Offline achievements (`beben-arcade-achievements`), a CRT
  scanline mode (on by default; 7 taps on the hub title, the konami code, or
  the settings toggle — the CRT Head achievement now tracks an explicit
  toggle). Hero imagery swaps once
  per hour (3h desktop cycle / 2h mobile cycle, 1.5s crossfade). In iOS
  standalone mode the game bar drops 40px to clear the status-bar blur.
- **Icons.** App icons use the supplied full-bleed joystick artwork. All five
  are square crops of `scripts/assets/arcadia-icon.jpg`; the two `maskable`
  files are the same full-bleed image because Android supplies the safe circle.
  They are palette-quantised PNGs (~95KB at 512px instead of ~200KB). Generate
  them with `py scripts/make_arcade_icons.py` (needs Pillow only).
  The 512px and maskable app icons are deliberately **not** in the `sw.js`
  precache: only the OS install surface fetches them, never a page. The 192px
  favicon and the Apple touch icon are precached.
- **Card icons are WebP.** The 22 game-card PNGs became 256×256 WebP at
  quality 90 in v35: 1710KB → 429KB. Keep them WebP; do not add PNGs back.

**Hard rules when touching `docs/games/**`:**

1. **Bump `CACHE` in `docs/games/sw.js` on every commit** — it is cache-first,
   so a stale cache name serves old files forever. The version label on the
   hub (`v52`) moves in lockstep as an on-device sanity check. During install
   the worker bypasses the HTTP cache so reused URLs receive the latest assets.
2. **Adding a game touches four places:** its `<slug>/` in the `sw.js`
   PRECACHE list, a 256×256 WebP card icon in `docs/games/icons/games/` plus
   its `<img>` in the hub card, the hub card itself in
   `docs/games/index.html`, and the `SLUGS` array in `arcade.js` (for
   achievements).
3. All arcade-internal links use trailing slashes. Use "Four in a Row", never
   "Connect Four" (trademark).

### Testing Arcadia

Run the local site from the repository root in one terminal.

```sh
python3 -m http.server 4186 --bind 127.0.0.1 --directory docs
```

Run the browser tests in a second terminal with Node.js and Chrome installed.
The temporary Playwright installation only runs the tests.

```sh
npm install --prefix /tmp/arcadia-test playwright-core
NODE_PATH=/tmp/arcadia-test/node_modules node scripts/test_arcadia.mjs
```

Set `CHROME` to override `/usr/bin/google-chrome` or `PORT` to change the port.
The tests exercise game rules, pause, settings and layout in a clean profile.
A separate profile installs the service worker and opens every game offline.

## Contact form

`content/site/contact.html` holds the plain Formspree form and endpoint.
Name, email and a project description are required; qualification fields
are optional. `docs/assets/JS/contact.js` prefills the requested package
and adds in-page confirmation or a retry; without JavaScript the form
still validates and posts normally. Mock the endpoint when testing.

**Spam protection lives in the Formspree dashboard, not here.** The form id is
public in the page source, so anything on the page can be skipped by posting to
Formspree directly. Only two settings actually help:

1. **Restrict allowed domains to `bebendesign.com`.** This is the real defence.
2. **Turn on submission notifications.** The free tier caps at 50 submissions a
   month and fails silently once hit, which loses leads without warning.

The honeypot only catches unsophisticated bots and cannot stop a direct POST.
The one codebase-side alternative would be routing submissions through a
Cloudflare Worker that checks `Origin` and rate-limits before forwarding, the
same pattern as the Sprite proxy. That is deliberately **not** done: it would
put the highest-value conversion path behind a service that needs its own
deploy and can fail independently, in exchange for protection the dashboard
setting already provides.

## Voice

Use “we” for Beben and “I” when Luis speaks personally. Legal copy names the
party, and Sprite keeps his own conversational voice. Run
`python3 scripts/check_voice.py` to catch misleading team claims and banned
marketing language in the rendered copy.

## Local preview

```
python -m http.server 8123 --directory docs
```

then open http://localhost:8123. The Worker's CORS allowlist includes
localhost:8123, so the live Sprite brain works from the preview too. Any other
port serves the site fine, but Sprite falls back to its offline replies.

Before committing, the checks that matter:

```
python3 scripts/check_voice.py      # first-person voice and banned constructions
python3 scripts/check_facts.py      # repeated facts still agree
python3 scripts/build_site.py
python3 scripts/build_tools.py
python3 scripts/build_blog.py
git status --short                  # a run against unchanged sources leaves this clean

python3 scripts/build_status.py --check   # 0 broken internal links
python3 scripts/find_unused_assets.py     # nothing unreferenced under docs/

grep -rhoE '(index|home|site|sprite)\.(css|js)\?v=[0-9.]+' docs scripts --include=*.html --include=*.py | sort | uniq -c
                                    # one version per file, or the bump was partial
```
