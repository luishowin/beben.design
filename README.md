# bebendesign.com

Source for [bebendesign.com](https://bebendesign.com), the site of Beben Design, a
design-led digital product studio in Westlands, Nairobi. Static HTML/CSS/JS,
served by GitHub Pages from `docs/`, no build step.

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
- **Old domain:** `beben.design` is parked at Porkbun. Parking does not redirect
  visitors. A permanent HTTPS redirect preserving paths and query strings
  must be configured separately if old links are to keep working.

Canonical URLs, structured data, social metadata, feeds, robots and sitemap
URLs use the new domain. The blog/tool generators and their templates must
keep using it too; do not rename the repository or replace email/social
handles when updating domain references.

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
  services/            one page: Websites, Brand identity, Product & UX,
                       terms, promises and FAQ. Retired service URLs are
                       redirect stubs into the anchors on this page.
  labs/ shop/ work/ about/ contact/         main pages
  new-home/            the move announcement: why, what changes, the small print
  tools/               redirect stub to /labs/
  sprite/ beben-arcade/ codex/             case studies (four-part, verifiable numbers)
  rev-log/             open project page, indexed
  kilimo-pal/                            project placeholder (noindex; not a case study)
  essential-watch/                       open project page, indexed
  blog/                GENERATED blog pages + feed.xml (never hand-edit; see The blog)
  legal/ privacy/ credits/ 404.html        support pages
  qr-code-generator/ contrast-grid/ character-counter/ dither-machine/
                       GENERATED tool pages (never hand-edit; see Labs)
  games/               ARCADIA by BEBEN DESIGN — standalone offline PWA, 23 games (see The arcade)
  redoubt/ kemmy-spa-concierge-preview/    client previews (intentionally standalone)
  assets/css/index.css design tokens + shared components (nav, footer, page-hero, grid,
                       FAQ, and section 20's rework primitives; see Shared CSS)
  assets/fonts/        self-hosted WOFF2 (three families) + fonts.css + OFL licences
  assets/css/sprite.css + assets/JS/sprite.js   the Sprite chat widget (vendored from github.com/luishowin/sprite)
  assets/JS/index.js   theme, mobile menu, reveal animation, FAQ accordion
content/blog/          blog posts as markdown (the SOURCE; not published)
content/tools.json + content/tools/    tool registry and per-tool sources (the SOURCE)
scripts/build_blog.py  renders content/blog/ into docs/blog/ (+ templates in scripts/templates/)
scripts/build_tools.py renders content/tools/ into docs/<slug>/ (see Labs)
cloudflare-worker/     Sprite's LLM proxy (deploys to Cloudflare, NOT part of the site)
legal-draft/           drafted Terms of Engagement, parked OUTSIDE docs/ so nothing
                       unreviewed is served. See legal-review.md
legal-review.md        what a Kenyan advocate needs to look at, and why
scripts/check_voice.py checks copy against the voice zoning (see Voice)
PROJECT-STATE.md       where this revision stands, what is left, what needs the owner
```

## Design system

- **Three fonts only, self-hosted:** Old Standard TT (h1/h2 serif), IBM Plex
  Mono (eyebrows, labels, CTAs), Inter (body; Inter 600 sentence case for card
  titles, step titles, FAQ questions). No League Gothic, no uppercase headings.
  The Google Fonts links are gone; `assets/fonts/fonts.css` is the single
  @font-face source.
- **Pink has four jobs:** the one italic `em` per headline, CTA links,
  hovered nav, focus outlines. The current page in the nav is separate:
  `#FFC710`, matching the ticker, with `--yellow-text` on light surfaces so
  the label stays readable. Decorative marks stay muted.
  `--highlight` and `--highlight-text` now hold the same brand pink,
  `#FF2D6A`: 3.30:1 on the light `--bg` and 5.12:1 on the dark one. That
  clears the 3:1 bar for large display text, the focus ring and fills, and
  clears 4.5:1 on dark surfaces, but normal-size text in pink on light
  surfaces sits below 4.5:1 by design. `.hero` remaps **both** to `--yellow`,
  matching the hero's yellow frame.
- **Layout:** full-bleed sections alternating plain / `.section--soft`, content
  inside a 1140px `.container`. Subpages open with `.page-hero`. Prefer open
  rows with top-border separators over nested boxes.
- **Animation:** `data-reveal` + `--i` stagger, driven by `index.js`. Never add
  a per-page observer.
- **Theme:** dark is the house default for a first-time visitor, and the
  `data-theme="dark"` attribute is hardcoded on `<html>` so no-JS visitors get
  the same. A saved `beben-theme` choice in localStorage always wins, and the
  toggle writes one. The head script applies the theme before first paint;
  `index.js` re-applies it at the end of body. Tool pages carry the same
  logic inline because they do not load the shared assets.
- **Copy:** no em dashes. Titles use hyphens, badges use middle dots, prose
  uses commas/colons/periods.
- **Shared CSS:** a pattern that appears on three or more pages belongs in
  section 18 of `index.css`, not copied again. A page's scoped `<style>` is
  parsed *after* the `index.css` link, so a page needing a different value
  still overrides at equal specificity with one line, and never needs
  `!important`. `.content-block`, `.cta-row`, `.tech-list`, `.decision`,
  `.metric`, `.honesty`, `.service-goal`, `.deliverables-*`, `.service-faq`,
  `.next-step` and `.tier-price` all live there.
- Page-specific styles live in a scoped `<style>` block in each page's head;
  shared patterns live in `index.css`. New pages copy the nav/footer markup
  verbatim from an existing page.

## The move ticker

The yellow strip above the nav announces the move to `bebendesign.com` and
links to `/new-home/`. It is one shared component: the markup is copied
verbatim before `<nav>` on every page that loads `index.css`, the styles live
in section 3a of `index.css`, and the pause handler is in `index.js`. The
track holds two identical groups, each with four copies of the line and at
least a viewport wide, so translating it by `-50%` loops without a seam and
the strip never runs out of text; hover, focus and the pause control all stop
it, and `prefers-reduced-motion` removes the motion entirely.

The seven generated tool pages do not carry it: they are deliberately
standalone files with their own inline styles, so a dated announcement would go
stale in an offline copy. The two client previews and the redirect stubs load
their own shells and never see the shared assets.

**To remove it after the move:** delete the `MOVE TICKER` block from the pages
and from `scripts/templates/post.html` and `blog-index.html` (then rebuild the
blog), delete section 3a of `index.css`, and fold the `--chrome-height` offsets
back to `--nav-height`. Bump all four shared assets again when you do.

## The blog

Posts are markdown files in `content/blog/`, rendered to real static HTML in
`docs/blog/` by a small generator. The generated pages are committed like any
other page, so hosting, SEO, and local preview work exactly as the rest of
the site.

**To publish a post:**

1. Write `content/blog/YYYY-MM-DD-your-slug.md` with front matter between
   `---` fences: `title`, `description`, `date`, `lane` (required; `buyer`
   or `build`); `author`, `tags` (comma-separated), `hero_image`, `hero_alt`,
   `draft` (optional). Images go in `docs/assets/images/blog/your-slug/` and are
   referenced with root-absolute paths (`/assets/images/blog/your-slug/...`).
2. Run `py scripts/build_blog.py` (one dependency: `py -m pip install markdown`).
   It regenerates every post page, the blog index, `docs/blog/feed.xml`, and
   the blog block of `docs/sitemap.xml`, and warns about em dashes and
   orphaned output folders.
3. Review, commit, push. Done.

The index leads with the newest post in the Latest slot, then a single
filterable list with All / For business owners / Build notes. There is no
pinned or featured section. Each post carries `lane: buyer` or `lane: build`.

A teammate without the toolchain can add or edit a markdown file through the
GitHub web UI; whoever merges runs the build. Two rules keep the system
honest: **never hand-edit anything in `docs/blog/`** (the next build
overwrites it), and **any nav/footer/sprite-version change to the site must
be mirrored in `scripts/templates/post.html` and `blog-index.html`**, then
rebuilt.

Upgrade ladder, when the team grows into it (design intent, not built yet):

1. **Auto-build:** a GitHub Action runs `build_blog.py` on push and commits
   the output, so writers never touch Python.
2. **Web CMS:** Decap CMS at `/admin/` committing markdown via GitHub OAuth,
   using a small Cloudflare Worker as the OAuth gateway (same pattern as the
   Sprite proxy). Accounts stay internal: they are just repo collaborators.
3. **Community/network features** would be a separate app on a subdomain;
   GitHub Pages stays the publishing layer.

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
<link rel="stylesheet" href="../assets/css/sprite.css?v=8.3">
<script src="../assets/JS/sprite.js?v=8.3"></script>
```

**Sprite's source of truth is now [github.com/luishowin/sprite](https://github.com/luishowin/sprite).**
The live playground is [luishowin.github.io/sprite](https://luishowin.github.io/sprite/).
The two files in `docs/assets` are vendored copies. Develop the face, motion and
chat in the standalone repo, then copy `sprite.js` and `sprite.css` back here.
The repo includes the public playground, the Worker and the Figma references.

**All four shared assets carry the same `?v=`:** `index.css`, `index.js`,
`sprite.css` and `sprite.js`, currently `8.3` across every page and template. Bump all four
together whenever any one of them changes, or returning visitors keep a stale
copy. `index.css` and `index.js` were previously unversioned, which meant a
returning visitor could get new markup against an old stylesheet.

To verify exactly one version string is in play:

```
grep -rhoE '(index|sprite)\.(css|js)\?v=[0-9.]+' docs scripts --include=*.html | sort -u
```

The six generated blog pages and the seven generated tool pages are reached by
editing `scripts/templates/` and rebuilding, never by hand.

Sprite has two brains. Offline (default safety net): a built-in
pattern-matching engine. Live: `SPRITE_CONFIG.apiUrl` at the top of
`sprite.js` points to a Cloudflare Worker that forwards chats to Fireworks AI
with the site knowledge as its system prompt. The API key lives only in the
Worker, never in this repo. Any Worker failure falls back to offline mode
silently. Conversation history follows the visitor across pages via
sessionStorage, and links in replies are allowlisted to this site, WhatsApp,
mailto, and tel. Deploy steps: [cloudflare-worker/README.md](cloudflare-worker/README.md).

### Expressions and events

The face is SVG. Two vertical pill eyes and a small mouth are driven by
`SpriteEmotion`, a central controller with twelve states, priorities, temporary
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
It shows all twelve expressions, geometry sliders, animation playback, idle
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
a self-contained installable PWA of 23 tiny offline games. It is intentionally
standalone: no `index.css`, no nav, no Sprite, no external fonts, and zero
references outside `/games/` so it runs fully offline once installed. It has
its own `manifest.webmanifest` and service worker (`docs/games/sw.js`, scope
`/games/`), separate from the main site.

- **Shared runtime.** `docs/games/arcade.js` (`window.Arcade`: settings/scores
  stores namespaced `beben-arcade-*`, an 8-bit Web Audio synth with
  `audio.jingle()`, haptics, top-bar chrome, `fitCanvas`, a fixed-timestep
  `loop` (240 Hz physics, so motion stays smooth on 75/90/120/144 Hz
  displays), `palette()`, `achievements`, `toggleCRT`) plus `arcade.css`. Each
  game is one self-contained `<slug>/index.html` that loads both.
- **Dark-only neon identity.** Tokens live in `arcade.css`: `--bg #000` and
  seven `--neon-*` accents. Every game owns one neon via a per-game `--accent`
  (set inline on `<html>` and through `Arcade.init({accent:'lime'})`), used for
  its card, in-game chrome, canvas art, and a game-over jingle. Game chrome
  stays dark. The optional skatepark backdrop around the playfield follows the
  device's light or dark appearance. Arcadia uses its own settings store.
- **Hub cards.** The hero card and all 23 game cards are `#000` with a 1px
  `#171717` border (border flips to the game's neon on hover). Each game card
  shows a frameless icon, the name in pixel type, a one-line description, and
  one to three `> GENRE` lines. CRT scanlines are **on by default** (static,
  no flicker — a strobe made fast sprites trail) and can be toggled off in
  settings. The in-game bar shows `< BACK` in pixel type next to the game
  title. The skatepark and Blockfall artwork are local WebP files precached
  for offline play.
- **Pixel display font.** `docs/games/fonts/press-start-2p.woff2` is a ~5KB OFL
  subset (uppercase glyphs only, so always pair it with
  `text-transform: uppercase`). Rebuild it with `py scripts/subset_arcade_font.py`
  (needs `pip install fonttools brotli`). Body text stays system mono.
- **Extras.** Offline achievements (`beben-arcade-achievements`), a CRT
  scanline mode (on by default; 7 taps on the hub title, the konami code, or
  the settings toggle — the CRT Head achievement now tracks an explicit
  toggle), and a rare INSERT COIN launch flourish. Hero imagery swaps once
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
   hub (`v38`) moves in lockstep as an on-device sanity check.
2. **Adding a game touches four places:** its `<slug>/` in the `sw.js`
   PRECACHE list, a 256×256 WebP card icon in `docs/games/icons/games/` plus
   its `<img>` in the hub card, the hub card itself in
   `docs/games/index.html`, and the `SLUGS` array in `arcade.js` (for
   achievements).
3. All arcade-internal links use trailing slashes. Use "Four in a Row", never
   "Connect Four" (trademark).

## Contact form

The form on `/contact/` posts to Formspree. The form `action` in
`docs/contact/index.html` holds the form id.

Fields: name, email, message (the one that matters), timeline. Plus two hidden
Formspree conventions, `_subject` and the `_gotcha` honeypot. Submission is an
in-page `fetch` with a focused `role="status"` region, so a successful send
never leaves the site; with the script dead it degrades to a normal POST.

**The triage is an enhancement, and the HTML is the fallback.** The markup
served is that plain form and nothing else: open `view-source:` and there is no
step markup in it. An inline script builds the flow at runtime by *moving* those
existing fields into steps, so with JavaScript blocked or broken the page is the
plain form, still required-validated, still posting to the same endpoint.

The flow is five situations, one pick, then three branched questions one screen
at a time, assembling into the same `message` textarea the no-script form posts.
The visitor can edit the assembled brief before sending.

Rules if you touch it:

- **Never remove a field, only relocate it.** A `required` field inside a hidden
  step cannot be focused by native validation, which is why every step validates
  before it advances and a capturing `invalid` listener reveals the owning step.
- **Real radios in a real fieldset.** They are visually replaced, never taken
  out of the accessibility tree, so arrow keys and the legend still work.
- Focus moves to the new step's legend on every transition, progress is a live
  region, and errors carry `role="alert"`.
- Questions are defined in the `SITUATIONS` array at the top of the script.
  Adding a situation means adding an entry; nothing else needs to change.
- **Do not submit the form while testing.** It posts to the live inbox and
  spends one of the 50 free-tier submissions.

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

Copy is zoned rather than governed by one rule, because the studio's proposition
is that a named human's judgment sets the direction. Stripping first person
everywhere would delete the thing being sold.

| Zone | Person | Where |
|---|---|---|
| Selling | First person singular | home, services, labs, shop |
| UI | First person singular | contact, 404, form copy |
| Case study | First person singular | work, sprite, codex, beben-arcade |
| About | First person singular | about, credits |
| Blog | First person singular | blog posts and the blog index |
| Legal | Third person, named | legal, privacy |
| Sprite | Playful, jokes, contractions | assets/JS/sprite.js |

`python3 scripts/check_voice.py` enforces it, and exits non-zero on a failure.
It parses rendered text rather than grepping source, so JS variable names and
CSS comments cannot trip a rule, and it also reads inline `<script>` string
literals on selling and UI pages, because the contact triage builds its copy in
JavaScript.

Deliberately excluded: `kemmy-spa-concierge-preview/` and `redoubt/` speak as
mock clients, and `games/` is a separate sub-app.

Two traps are encoded in the checker rather than rediscovered. A plain
`\bsolution\b` also matches inside "resolution". And `\bus\b` matches the
uppercase half of "en-US". Exemptions are narrow and named: "Does It Fit?" is a
product name.

**One claim that is not a style rule:** the site is written by one person across
three git identities. Copy asserting a team is a factual problem, not a tonal
one, and the checker fails it wherever it appears.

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
python3 scripts/build_tools.py      # both generators must be idempotent:
.venv/bin/python scripts/build_blog.py
git status --short                  # a run against unchanged sources leaves this clean

grep -rhoE '(index|sprite)\.(css|js)\?v=[0-9.]+' docs scripts --include=*.html | sort -u
                                    # exactly one version, or the bump was partial
```
