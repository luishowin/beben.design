# Site revision, state of play

## 2027 website refresh

- The homepage is the source for the studio navigation and footer. Edit
  page bodies under `content/site/`, Journal posts in `content/blog/`, and
  offline tool sources under `content/tools/`. Refresh the published HTML
  with `python3 scripts/build_site.py`, `python3 scripts/build_blog.py`, and
  `python3 scripts/build_tools.py`. The outputs are static under `docs/`.
- Foundation starts at $250 / KSh 32,750, Studio at $580 / KSh 75,980, and
  Signature at $1,600 / KSh 209,600. The proposal sets the project-hour
  cap; exact caps have not been supplied. Ongoing support (Care, Growth,
  Design Partner) is no longer priced publicly: the Services page says each
  project needs a different level of involvement and is scoped individually.
- The portfolio includes four projects with scope details available in the
  brief or repository. Add the remaining projects when their descriptions,
  deliverables and imagery are available. For Nanyuki, the site describes
  direct contact with the property pending confirmation of the booking flow.
- **Luis — Sprite follow-up:** refresh the character's look, chat UI and
  source material in the Sprite repo. Both the offline replies and
  `docs/sprite.md` refer pricing queries to Services & Pricing for now.
  Redeploy `cloudflare-worker/sprite-proxy.js` separately to update the
  deployed guide's list of top-level pages.

## Domain migration and consent-based analytics

GitHub Pages now has `bebendesign.com` in both `CNAME` files. The owner has
configured Cloudflare DNS and verified the new Search Console property.
Website URLs, metadata, generators, documentation and Sprite sources have
been migrated to the new domain. The repository name, email address and
social handles remain unchanged. The old domain expired on 25 November 2026
and is being retired; external profiles and client-site credits should use
`bebendesign.com`. Earlier entries below describe the old site state,
including the former custom domain.

GA4 `G-RN3XPCCE2S` is integrated directly in the shared site script, not
through GTM. No Google analytics code loads before explicit acceptance.
The footer preference control supports rejection and withdrawal; the choice
expires after 180 days. Advertising storage/personalisation and Google
Signals are disabled, and page URLs/referrers omit query strings/fragments.
The main site's privacy/legal copy and measurement panel now reflect this.
Downloadable tools, offline games and client previews stay untracked.
Shared asset references were bumped to `8.4`; the arcade cache/hub version
was bumped to `v38` for its domain-link changes.

Validation before publishing:

- `node scripts/test_analytics.mjs`: consent, rejection, persistence, expiry,
  withdrawal, cross-tab changes, host restrictions, URL sanitisation and
  duplicate prevention pass without network access.
- `python3 scripts/check_facts.py`: facts agree across 48 files.
- Blog and tool generators rebuilt successfully.
- `python3 scripts/build_status.py --check`: current; 1,342 internal links,
  none broken. The source scan reports one consent-gated analytics integration.
- Canonical/sitemap/feed checks and mocked Sprite Worker tests passed.
- Browser inspection confirmed the consent panel appears without a Google
  script before consent. Live GA4 collection still needs post-publish testing.
- `git diff --check`: clean.

Publishing this commit on `main` triggers the normal GitHub Pages deployment.
Unrelated local arcade artwork/styling, manuscripts and scratch scripts are
not included in this migration/analytics commit.

External deployment/checklist still required:

- Redeploy `cloudflare-worker/sprite-proxy.js` to the existing Cloudflare
  Worker; git does not deploy it. The new origins and knowledge URL require
  this code deployment, not just a `sprite.md` update.
- Update Formspree's domain restrictions and test a contact submission.
- Submit `https://bebendesign.com/sitemap.xml` in the verified Search Console
  property.
- GA4 `G-RN3XPCCE2S` is now in the shared site script behind explicit opt-in,
  without GTM. Offline tools/games and client previews stay excluded.
  Review the web stream URL, enhanced measurement and retention settings,
  then verify consented visits in Realtime after publishing.
- Retire the old domain. `beben.design` expired on 25 November 2026 and will
  not be renewed or redirected, so external profiles and client-site credits
  should point to `bebendesign.com`.

## Search and structured-data pass (8 Dec 2026)

A search-focused pass ran after the domain migration. It did not change the
visual system, voice or prices.

- **Links:** 1,948 internal links checked with 0 broken. No `beben.design`
  URL remains in `docs/`. `docs/CNAME`, `robots.txt`, canonicals, OG URLs,
  feeds and the sitemap all use `bebendesign.com`.
- **Sitemap:** 41 URLs now match the 41 indexable pages. `/games/` was added
  by hand; the Labs and Journal blocks remain generator-managed.
- **Structured data:** 40 indexable pages carry one shared `@graph`
  (Organization/ProfessionalService, Person, WebSite, WebPage and
  BreadcrumbList). Page-specific nodes add the services and package offers,
  12-question FAQPage, AboutPage/ContactPage, work and Labs ItemLists,
  Blog/BlogPosting, and SoftwareApplication for the seven tools and Arcadia.
- **Metadata:** every indexable page has a title of 19-64 characters, a
  description of 121-158 characters, self-referencing canonical, complete
  OG/Twitter tags, image dimensions and image alt text.
- **On-page:** the homepage names Beben Design and Nairobi next to the H1;
  the About page has a Studio facts block; services and contact repeat the
  location naturally; case studies, blog posts and tools link back to
  services or contact.
- **Housekeeping:** the 404 no longer self-canonicalises; README,
  PROJECT-STATE and Worker documentation no longer describe the old domain
  as parked; the Organization logo points at the 180x180 icon.

Validation for this pass: `build_status.py --check` (1,948 links, 0 broken),
`check_voice.py`, `check_facts.py` (68 files), `test_analytics.mjs`, a
JSON-LD parse/reference audit, a sitemap/indexable-page comparison, and
`git diff --check`. Headless Chrome checks covered the homepage and About at
1280px.

Owner follow-up outside the repo:

- Replace the old-domain website links on the GitHub profile,
  `luishowin.github.io`, the Nanyuki Country Home and Essential Watch
  footers, and the social bios.
- Allow `bebendesign.com` and `www.bebendesign.com` in Formspree.
- Enable Enforce HTTPS in GitHub Pages, then submit the sitemap in Search
  Console.

Unrelated local arcade artwork/styling, manuscripts and scratch scripts are
not included in this commit.

---

Six pieces of work are on `main`: the phase 0-1 corrections, brief v2 phases
1 to 4, the Sprite knowledge rework, the run described below, which closed
v1 phases 7 and 8 and the v2 phases 5 and 6, an arcade gameplay pass, and a
private-tools pass that added EXIF, checksum and text diff. The later passes
each have their own heading. GitHub Pages serves `docs/` from `main`, so
pushing `main` publishes.

The Cloudflare Worker still does not deploy from git, but it no longer needs to
for a content change. It is current, and it reads Sprite's facts from
`docs/sprite.md` at runtime, so pushing that file is the deploy.

Both briefs were audited against the working tree before any code was written.
The first was wrong about the repo in fourteen material ways. v2 was
substantially more accurate, and wrong in five, recorded below so the work is
not re-scoped against things that are already true.

---

## Decisions taken

| Decision | Answer |
|---|---|
| Entity | Sole proprietorship. No corporate veil, which is why the liability drafting needs an advocate. |
| Pricing | `$99` stays, reframed as the **Foundations** package. Not a bare anchor. |
| Legal | Parked. The drafted Terms of Engagement sit in `legal-draft/`, outside `docs/`. |
| Budget bands | **Removed, and they stay removed.** v2 asks for them back; this is the one place v2 does not override v1. Timeline does the qualifying. |
| Voice | Zoned, not banned. See the Voice section of the README. |
| About page | No `/about/`. The philosophy is folded into `/services/how-we-work/`, the one zone where the studio may describe itself. |
| Support pricing | Structure published, figures marked `Price TBC`. Nothing invented. |
| Formspree spam | Dashboard domain restriction, now to `bebendesign.com` and `www.bebendesign.com`. Nothing further is possible in the codebase; the reasoning is in the README. |

---

## Shipped

### Phase 0-1

**Facts corrected.** The site published five false statements about data
processing, and claimed ODPC registration that has not happened. All removed,
and the six real processors are now disclosed with the US transfer named.

**Conversion routed.** The contact form was never missing, it was orphaned. The
homepage hero CTA called `preventDefault()` and copied an email instead of
opening anything. Ten CTAs now route to the form.

**Proof.** Three case studies: Sprite, Beben Arcade, Codex. Every number read
off disk and independently re-run. No visitor-side metric appears anywhere,
because the site runs no analytics.

**Services split.** One 830-line page became a hub plus four detail pages, with
FAQPage JSON-LD regenerated from the visible text so the two cannot drift.

**Accessibility.** An unguarded `localStorage` read that blanked every page, a
chat launcher that was not keyboard operable, invisible focus on every form
control, sub-AA red on body text, 22px tap targets, and a theme flash.

**CSS consolidated.** `.cta-row` existed in 13 copies. 103 duplicate rules
removed across ten files.

### Brief v2, phases 1 to 4

**Voice zoned.** 86 failures at the start, none now, enforced by
`scripts/check_voice.py` rather than by memory. Copy asserting a team that does
not exist is gone: Sprite said "I'll pass that along to the team", and two pages
promised "the people who will actually build it". One author, three git
identities.

**Migration & Rebuild** added as service 05, the service the site was already
positioned for and never named. Bring the mess, keep what is worth keeping,
rebuild the rest properly. Never phrased as refusing to fix other people's work.

**`.next-step` promoted.** The closing CTA trio was copy-pasted on 10 pages
under three different section wrappers, with the supporting paragraph already
forked into a page-scoped rule. Same drift `.cta-row` was consolidated out of.

**How we work** publishes what a site costs to run, itemised from this site's
own stack, what the client owns and from when, what a pivot costs, and four
support tiers with the content-versus-structural line written out.

**Contact triage.** Five situations, one pick, three branched questions one per
screen, assembling into a brief the visitor can edit. Progressive enhancement:
the served HTML is the previous plain form, and the flow is built at runtime by
moving those fields into steps.

### Sprite

**Knowledge has one home.** The Worker deployed in production turned out to be
an older generation of the file than the repo's, with no runtime knowledge fetch
at all. That is why the live Sprite still quoted pre-Foundations pricing: the
site was corrected, the Worker was never re-pasted.

The fix was to stop keeping two copies of the facts. The Worker now holds only
the stable core, meaning personality, the one-person rule, contact details,
top-level paths and the linking rules. Services, projects, pricing and tools
live in `docs/sprite.md` alone, which the Worker fetches every five minutes.
**Changing what Sprite knows is now a git push.**

Because that removed Sprite's fallback knowledge, the prompt gained an
instruction for the degraded case: when the extended knowledge does not cover
the question, say so and point at `/contact/` rather than filling the gap from
general knowledge about design studios.

**Model.** `gpt-oss-120b`, the 20b having been retired. Two comments written for
the old model were wrong and are fixed: the header claimed the default was
`llama-v3p1-8b-instruct`, untrue since `bd16a6f`, and the cost note quoted 20b
rates. 120b is $0.15/M input and $0.60/M output, double the old figures, 128K
context. `MAX_TOKENS` went 450 to 700 because reasoning tokens count against the
cap and 120b reasons more, so the old ceiling truncated replies mid-sentence.

**A silent cliff, closed.** `sprite.md` is sliced at a character cap with no
error, from the tail. The new sections took it to 8,177 against a 8,000 cap, so
it would have quietly lost its last section. Trimmed to 7,948, the cap raised to
12,000, and `build_tools.py` now fails the build if the file passes it, because
the generator rewrites the tools section and adding one tool would walk it off
the same cliff. The two limits must be kept in step.

**The seasonal banner was never wired up.** `sprite.js` has mapped the chat
panel's header to nine dated images since `bd16a6f`, but `docs/assets/images/
banners/` did not exist. Only `summer` resolved, because it alone pointed
outside that directory at `sprite-profile-banner.jpg`. Every other day of the
year served a 404 into a `background-image`, which fails silently: the panel
opened with 140px of dead space above Sprite's name. It had been doing that
since 1 September, and nothing reported it.

Eight images now exist, drawn as one set: four seasons, and five holidays sliced
from a single collage. Sourced at 1672px and published at 760px, the width the
380px panel needs at 2x, as WebP. **7.7MB of PNG became 556KB**, which matters
because this loads on every page of the site, not just one. The date logic was
tested by running the shipped `getSeasonalBanner` against a stubbed clock for
all 365 days of 2026 and fetching whatever each returned: nine distinct images,
all 200, no gaps.

The PNG masters were deliberately **not** committed, and have since been
deleted. They were 11MB of unreferenced source art sitting inside `docs/`, the
published directory, so committing them would have made item 9 below worse in
the same breath as fixing a bug. All eight derivatives are tracked and
referenced, so nothing shippable went with them. **They were never in git, so
there is no copy**: the 760px WebPs are now the only surviving version of that
artwork, and a redraw at a different size starts from scratch.

### v1 phases 7 and 8, v2 phases 5 and 6

**The homepage stopped inventing things.** `index.html` pulsed a green "live"
dot over four metrics that random-walked in JavaScript and ten invented
activity lines, under the heading "Beben engagement - live status". None of it
was real, next to case studies whose whole claim is that every number was
re-run from source. It is now measured: `scripts/build_status.py` counts the
site and writes the panel between markers. Pages, internal links checked and
broken, CSS and JS weight, JavaScript dependencies, analytics scripts, cookies.
The date stamp moves only when a figure moves, so a rebuild on an unchanged
tree writes nothing, like the other two generators. **The honest version is
also 3.8KB smaller**, because the simulation went with it.

Each detector was tested by injecting the thing it looks for. A tracker, an
off-site script, a `document.cookie` write and a dead link all fire, with the
file named. The first pass reported three analytics scripts, all false: `gtag(`
matched inside `createSvgTag(`, and Sprite's case study *lists* five vendors in
a sentence about not using any of them. Trackers are now matched against code
surfaces only, never prose.

**`#9148ff` is gone**, the fifth colour outside the system, replaced by the
`--highlight-text` token that exists for exactly this. Its neighbour turned out
to be worse: `.tui__check` was brand yellow on a light surface at **1.36:1**,
which is not a colour, it is an absence. `--yellow-text` now follows the
`--highlight-text` pattern, dark amber in light mode at 4.98:1, unchanged
banana in dark where it already clears AAA.

**Easter is computed.** The banner was hardcoded to 20-31 March. Easter 2026 is
5 April, so it showed on twelve days that were not Easter, missed the day, and
ate the first twelve days of spring. Anonymous Gregorian computus now runs the
window from Good Friday to Easter Monday, both public holidays in Kenya.
Verified against ten known dates from 1997 to 2038, and every day of 2026, 2027
and 2038 walked: nine banners, no gaps. The window straddles March and April in
2029, 2040, 2051 and 2056, which the old month-and-day comparison could not
have handled at all.

**`.footer-nav`** was 11.2px links inside a 43.5px inherited strut. The row
looked right only because that accident was near the height a tap target should
be; the link itself was 14.4px. All four are now 44px boxes, and the row height
is deliberate.

**The social profiles are linked, and one was fictional.** The homepage JSON-LD
claimed three `sameAs` profiles and linked none of them. Instagram and Behance
are real and verified, and now sit in every footer. The LinkedIn URL returns
404, and so does the `/company/` form of it, so it has been removed rather than
published: `sameAs` is a claim to search engines, and that one was not true.
**If there is a real LinkedIn, give me the URL and it goes back.**

**The coordinates have a checker instead of a convention.** They were written
three ways, so a grep for any one spelling found some of them and reported
success. `scripts/check_facts.py` normalises all three before comparing, which
is the thing a grep cannot do, and also pins the email and the city. The
sprite.js spelling stays as it is: that string is spoken, and `speak()` strips
tags without decoding entities, so `&deg;` would be read out character by
character.

**Tools carry run-mode badges**, and every badge is checked before it ships.
`browser` is refused on a page containing an off-site script, a `fetch`, an
`XMLHttpRequest`, a `sendBeacon`, a WebSocket or a posting form. `download` is
refused for a tool with no generated file, `self-host` without `download`. All
four refusals were tested by making them fail. The hero teaches the three words
before the cards use them. v2 4.5 also asks for a "promise-not-photo" hero: the
hero had no photo, so only the promise half was real work.

**`/work/` is grouped by problem, not medium.** Nobody arrives looking for a
service worker. Three groups: when a stranger has thirty seconds, when the
network is not there, when the software lives inside a device. Status moved
into the eyebrow, so the four live things and the three still in design say so
on the card rather than only in the CTA label. The zigzag was
`:nth-child(even)`, which counts inside one container and would have broken at
every new heading; it is now stated per card in reading order.

**The case-study skeleton is six parts**, adding *what is still wrong* and
*what happens next* to the four that existed. The brief's own six were not in
the repo, so these are proposed rather than transcribed: problem, versions that
did not ship, what is running now, what can be counted, what is still wrong,
what happens next. Sprite already had a roadmap, so it needed one new section
and both live in one soft band, because inserting a section into a strictly
alternating stack inverts every surface below it including the shared
`.next-step`.

Writing *what is still wrong* found a real one. The arcade case study published
"a precache list of 25 entries" twice. The list holds **20**, and git says it
has held 16, then 18, then 20, and never 25. Corrected, and the correction is
now published in the section itself, because a hand-typed number drifting from
a hand-maintained list is exactly what that section is for. The other seven
figures on that page are exact to the byte.

**Two latent bugs, found on the way in.** `build_blog.py` was not idempotent:
the templates were never bumped when Sprite's assets went to 4.5, so running it
dragged all six blog pages back to a stale `?v=4.4`. The asset version is one
value everywhere now, which is what the check at the bottom of this file was
always asking for. It landed on `4.6` and moved to `4.7` with the nav height.

### Arcade gameplay pass

Player-reported fixes across seven games plus the shared runtime, all verified
in a live browser against a local server. This is not the v2-9 hub overhaul,
which remains tracked separately.

**CRT is now on by default.** The scanline overlay is static: the old `steps(2)`
flicker strobed the whole screen at ~8 Hz, which made fast-moving sprites look
like they left trails and reads as dropped frames. The default flip reaches
fresh settings; anyone who explicitly switched CRT off keeps it off, because
their choice is stored. The CRT Head achievement would have unlocked for
everyone under the new default, so it now tracks an explicit toggle instead.

**Motion was quantized to 60 Hz regardless of the display.** The shared loop
stepped physics at a fixed 1000/60, so on a 75/90/120/144 Hz panel fast objects
advanced in irregular jumps — judder, the other half of "doesn't feel like
60fps". The step is now 1000/240, which is fine enough that motion reads as
smooth at any refresh rate; every game's update is dt-scaled, so nothing else
changed. `brick-bash` and `paddle-duel` also read `getBoundingClientRect()` on
every pointermove — a layout flush per mouse event at 500-1000 events/s on
gaming mice — and now cache the rect on resize.

All 20 games were walked in a headless browser after the loop change: zero
console errors, and movement re-checked on the two accumulator-based games.

**maze-muncher was actually broken.** Hitting a wall stopped the muncher
mid-cell, but turns only trigger at cell centres, so the input queue could
never fire again — permanently stuck. Fixed by snapping to the centre of the
cell being left when blocked (floor/ceil by travel direction, so the snap
never lands inside the wall), plus a slightly wider turn window. Verified by
driving the muncher into a wall with real key events and reading exact game
state: reverse and turn-from-wall both work.

**The smaller requests.** 2048: flat 90ms linear slide (the pop/spring is
gone), the absorbed tile slides under its survivor, board glow removed, and
reaching a 2048 tile now pays a +2048 bonus with a gold confetti burst and a
persistent "★ 2048 TILE" badge. Skystack: a drop guide — rails bracket the
moving slab and a bright band shows the landing cut, going accent in the
perfect window. Hop-across: the circle is a pixel goose. Pixel-dash: a full
redraw — golden-hour gradient, sun, clouds, five cactus variants on two
parallax layers, dunes, a lizard in a cowboy hat, rock and vulture obstacles,
and night (stars, moon, dark ground) after 90 s of running with a 4 s
crossfade.

The 2048 confetti path is verified structurally but was not played to a real
2048 tile; it shares the trigger the fanfare already used. The service worker
cache moved to `v13` with the hub label in lockstep, per the hard rule.

### Arcade polish pass (2)

A second round of player requests, same verification discipline: every visual
change was checked against real canvas pixels in a headless browser, not just
eyeballed in code.

**Snake.** The food is now a pixel apple (red body, darker edge, leaf, stem) and
the head is a bitmap sprite — dark-green outline, lighter snout, white-and-black
eye — rotated to face the direction of travel. Grass tufts got denser and two
shades of green (still decorative). The hub icon briefly became a hand-drawn
pixel apple; that was a misunderstanding of where the apple belonged, and the
original icon was reinstated in the next commit.

**Paddle Duel.** The ball is a pixel tennis ball (optic yellow disc, white seam
curves, shaded edge) and the court reads as a padel court now: blue turf with
mowed stripes, glass back walls with frame posts, metal mesh side walls, white
boundary and service lines, and a proper centre net band.

**Wingbeat.** Pipes cycle through all six neon colours. The first cut coloured
by the pipe's current array index, which resets as gates leave the array — the
last three colours could never appear. Colour is now assigned at spawn and
stays with the pipe for its whole flight; verified by disabling collision
temporarily and reading pixels (orange and yellow pipes visible, which were
impossible before).

**2048.** Every power of two has its own pastel — cream, apricot, pink, lilac,
lavender, baby blue, aqua, mint, butter, peach, and gold for 2048 — dark text,
flat, no glow.

**Brick Bash.** The ball is red with a white shine. The bricks are a diagonal
mosaic across all seven neons with a glossy top edge and shaded bottom, instead
of three row colours.

**Mines** and **Rockfield** both carry a small-print instruction line now.
Rockfield's rocks are vibrant pixel boulders — eight neon hues with outline,
highlight and shade — and smashing reveals what was hiding underneath (gem
diamond, bomb with fuse, or dust), which fixes the prototype's confusing
invisible gem/bomb cells: everything is a rock until you smash it, matching
the game's own header comment. The field still refills while less than 45% is
cleared, so fresh rocks keep coming.

**Skystack.** The background is pixel art: hard band gradient from deep space
to warm sunset, deterministic stars with sparkles, a pixel moon, and slow
blocky clouds.

**Pixel Dash.** Obstacles went high-contrast: dark silhouettes with a bright
golden rim-light by day, moonlit-light bodies at night (the ground goes dark,
so the contrast inverts), and the vulture got a bright beak. Cache `v14`, hub
label in lockstep.

### Theme toggle, brand red, navbar, hero CTA

**Toggle rebuilt as a travel pill.** The old in-place sun/moon crossfade is now a
single `132px` pill (later tightened to `122px`): the icon mover travels the pill
width and rolls ~205 degrees while the Figma sun/moon crossfade at the midpoint,
and the LIGHT/DARK labels crossfade with a small translateX. Figma exports live
in `docs/assets/icons/sun.svg` + `moon.svg` and are inlined verbatim; the mover
parent owns translate/rotate, each icon only fades/scales. The moon needed two
corrections in CSS (vertical flip, then horizontal mirror, then a 45-degree
clockwise tilt, eased back 30 degrees counter-clockwise on mobile). Same
`beben-theme` / `data-theme` / pre-paint logic, both labels always in the markup
so JS only syncs `aria-pressed`/`aria-label`. Mobile keeps a 30px icon-only
circle. Dark pill blends into the nav (`var(--nav-bg)`), light pill is white
with onyx text (white-on-white would have been invisible). Verified travelling
offset + overshoot settle in a headless browser, both directions, persistence
across reload, tool pages, zero console errors.

**Brand red is `#E20531`.** `--highlight`/`--accent` moved off `#E71D36`
everywhere (index.css both themes, tool shell, sprite fallback). The accessible
`--highlight-text` pair stays: the new red measures 4.48 (light) / 3.77 (dark),
still under 4.5:1 for body text. Tool-internal `#E71D36` demo data and error
colours (contrast-grid, qr-code-generator) intentionally untouched.

**Navbar** is 70% (`--nav-bg` alpha 0.86 to 0.7, tool shell included) with a
10px backdrop blur on both prefixes. This also fixed a latent mismatch where
Safari got `blur(2px)` against everyone else's `blur(12px)`.

**Hero CTA is a pill** (`.cta-link.cta-pill`, hero only): 1px ring now
`var(--border)` — faint on the dark photo in light site-theme, by request —
translucent black resting fill, yellow-tint brightening on hover (no motion),
219px wide with the arrow in its own span 28px off the text.

Asset lock moved `4.7` to `5.9` across all four files in lockstep; both
generators re-ran idempotent, status panel re-stamped, voice and facts clean.

### Homepage refinement pass

**Toggle scaled to the nav rhythm.** `122x38` to `104x32`, icon 24 to 20,
labels 0.78 to 0.7rem, travel recomputed so the roll and midpoint crossfade
are untouched. Mirrored in the tool shell and rebuilt. Mobile keeps the 30px
icon-only circle, still past the 24px AA minimum.

**Services are six, in a bento.** Posters and Print, the AI card and
Rebranding are gone from the grid; the six that remain carry concise
second-person descriptions. Layout is a deterministic dense grid
(`4+2 / 2+4 / 3+3`, `grid-auto-flow: dense`), collapsing to full/half rows on
tablet and a single column on mobile. No holes, no randomisation.

**CTA pills share one recipe.** The services, case-studies and contact CTAs
use the hero pill's styling (1px `var(--border)` ring, transparent fill, same
padding, white fill on hover) with the theme red ink instead of the hero's
photo yellow. The supplied 22x21 services SVG, 73x67 paper plane (scaled to
22px wide) and 14x14 arrow are inlined verbatim with strokes re-pointed to
`currentColor`, because the fixed `#141B34` is invisible in one of the themes.
Text precedes the icon, per request. Destinations unchanged.

**AI Integration is a banner, not a card.** New plain `#ai` section between
Services and Work, linking to `/services/` (no `/ai/` page was invented). The
banner pill carries the supplied 5x5 sparkle SVG at 60px with its blue
gradient intact, and the 14x14 arrow far right; hover turns border and arrow
the stars' `#68B1FF`. Copy is second-person and avoids the banned `leverage`.
Inserting the section flipped every downstream surface one step, preserving
the strict plain/soft alternation.

**Case studies are editorial.** Sprite, Codex and Arcadia (labelled Arcadia,
linked to the existing `/beben-arcade/` file) with real project art inside
geometric masks: rippled circle, pentagon, and a regular hexagon locked at
`200/173` so it never squeezes. Hover tilts the shape and drifts the image
(~420ms); `prefers-reduced-motion` disables it; nothing is hover-gated.

**Tooling is five pills, not clickable.** HTML/CSS, React, Python, SQLite and
Rust (Framer and WordPress removed) using the supplied wordmark WebPs, now in
`docs/assets/images/tooling/`; the Rust mark inverts in dark mode. Hover gives
a subtle per-technology tint. Process hover timing moved to 200ms, FAQ gained
"What is the vibe like?" (homepage answers drop the shared left rule), and
`.back-to-top` is a pill site-wide.

Asset lock moved `5.9` to `6.1` in lockstep; both generators re-ran
idempotent, status panel re-stamped, voice and facts clean. Measured at
commit: 33 pages, 1042 internal links checked and 0 broken.

### Full-viewport hero, pill system, mobile nav overhaul

**Hero is `100dvh` with a `100vh` fallback.** Content-driven height became
`min-height` plus flex centering; photo, scrim, grid layers and the
`--nav-height` tile offset untouched. Verified at 1440x900, 390x844 and
390x2600 in headless Chrome: no horizontal overflow, no over-cropping.

**Pills share one glass recipe.** Resting fill is translucent with a 10px
backdrop blur (both prefixes); hover travels a fill in from the left on a
`::before` layer (`scaleX`, 350ms snap easing, text above at `z-index: 1`,
focus mirrors hover). Ink is white everywhere: hero keeps its dark photo
fill, site and AI pills sit on a deep-sea `rgba(10, 20, 35, 0.72)` glass so
the white clears ~7:1 in both themes. The sweep is `#ff4e74` on hero and
site pills (~3.2:1, inside the 3:1 fills bar), blue `rgba(104,177,255,0.22)`
on the AI pill, which additionally blooms a two-layer blue glow
(`#68B1FF` ring/halo, `#BDDDFF` aura). Reduced motion disables the travel.

**Grid is 20% quieter, relatively.** `--grid-line` `0.04` to `0.032` both
themes, `--hero-grid-line` `0.06` to `0.048`. Geometry untouched.

**AI is a pill, not a banner.** Stars (20px, gradient intact) + `Put AI to
work.` (renders uppercase via the shared pill type) + 10px icon gap + 12px
diagonal arrow with 1rem spacing. The one-shot star nudge
(`IntersectionObserver` in shared `index.js`, transform-only) survived the
resize and was observed firing in Playwright.

**Mobile nav fills, locks and leads left.** Overlay is explicit
`100vh`/`100dvh` at `z-index: 200` with the navbar at 201 so the
hamburger-turned-close stays reachable; background is translucent
(`0.82`) with matching blur. Scroll-lock covers root and body, compensates
the scrollbar, restores scroll position; overlay scrolls internally with
`overscroll-behavior: contain`. Items are left-aligned in container rhythm,
cascade from `-10px` at 250/280ms with the existing 50ms stagger, and set
in Inter 700 at a fixed 32px (Inter URL extended to `:700` on all
`index.css` pages; tool-shell and arcade standalone surfaces excluded).
Verified open in light and dark, including a real-hover glow capture.

Asset lock moved `6.1` to `6.5` in lockstep; blog rebuilt from templates
(font + version only), status `--check` clean, voice and facts clean.

### Services list, project cards, CTA backdrop (assets `6.6`)

**Homepage Services is a numbered list, not a bento.** Six rows, same
titles and descriptions, each a full-row link: grey mono number
(`01`-`06` in `var(--text-muted)`), title plus description, 14x14
diagonal arrow SVG pinned far right. Header is now eyebrow `Services`
plus `From ideas to tangible products.` Best-fit detail links:
Websites, Mobile UI, Desktop App UI and HMI point at
`/services/ui-design/`, UX Research at `/services/ux-research/`,
Branding at `/services/brand-identity/`. Duplicates are deliberate:
UI Design and Component Systems is the system covering all screen UI.

**Work is three rectangular image cards.** The circle/pentagon/hexagon
masks and tag rows are gone. Full-width black cards (`18px` radius,
`320-420px` tall): photo at full strength top/right diffusing through
a double gradient to solid black bottom/left, kind eyebrow plus title
plus a shortened second-person body, and an `open case study` glass
pill bottom-right. Whole card links to its case page. A dot/prev/next
snap nav was built, then removed at the owner's request: plain stacked
cards. New art from `~/Downloads`, optimized to WebP in
`docs/assets/images/projects/` (1.1MB of source to 143KB total);
the Arcadia cover was later swapped for an updated source
(`arcadia-updated-cover.png`, 2.4MB to 258KB at 1600px).

**Contact CTAs share one photographic backdrop site-wide.** All 11
`.next-step` bands plus the homepage `#contact` section sit on the
Skybound wind farm (`skybound-wind-farm-haven.webp`, 2.7MB to 243KB)
under a `0.58` dark overlay. Copy inside is forced light in both
themes (white headings with hero-style text-shadow, white at 85%
body, white text links) and the red headline accent goes yellow per
the hero precedent. Pills keep their own fills and read as-is.

**Smaller requests in the same run.** Services next-step: pro tip and
the WhatsApp/email links removed, one `Start a project` pill to
contact with a WhatsApp-green glow on hover. Pipeline cards carry a
tiny `›` chip on each divider (wide screens only, where all four sit
in one row). Contact page: call and WhatsApp are matching green-glow
pills, triage Continue reads `Continue ›`, and the FAQ keeps its
expand animation while a previously open item snaps shut (inline
per-page script toggling a `transition: none` class pre-paint, so the
shared `index.js` accordion and its version lock are untouched).
Homepage contact pill: paper-plane SVG replaced with the standard
14x14 diagonal arrow.

Asset lock moved `6.5` to `6.6` in lockstep (shared CSS changed);
blog and tools generators re-ran idempotent, status `--check` clean,
voice and facts clean. Measured at commit: 33 pages, 1048 internal
links checked and 0 broken, CSS+JS 110KB uncompressed.

### Services cover hero (after `6.6`)

Synced from an unpushed MX500 working copy, then deleted: the
services hub gains a `page-hero--cover` (new
`services-blueprint-workshop.webp`, 124KB, dark gradient for legibility
plus a vertical variant on mobile) and all five `Read more` links become
bordered `read-more-pill`s carrying the diagonal-arrow SVG. Mode-only
noise from the MX500 mount (`644` to `755` on 201 files) was left behind.

### Pill unification, work cards, asset lock `6.8`

**All homepage pills are the hero pill now.** The `cta-pill--site`
deep-sea variant is deleted: All services, Put AI to work, All case
studies and the contact Start a project reuse `.cta-link.cta-pill`
exactly (translucent black fill, text arrow at 28px). The AI pill keeps
its blue hover fill plus glow, nothing else. Its star SVG, entrance
nudge keyframes and observer hook went with the icons; the shared
`index.js` null-guards, so it no-ops. Restoring the contact pill exposed
a real bug: shared `#contact a` outranks the pill class and would have
set dark ink on the dark fill in light mode, so the scoped ink guard is
back, retargeted at `.cta-pill`.

**Hover fill is black.** Pink `#ff4e74` to brand yellow `#ffc710` and
then to `#000`, per request, in shared `index.css`, so hero and all
four pills moved together. The yellow interlude measured ~1.4:1 white on
yellow and is recorded so nobody restores it as a fix.

**Card pills match.** The `open case study` pills take the same
translucent fill, black travelling fill on card hover, and hero arrow
spacing. Titles stay white: the `#ffd9e1` hover tint is removed on home
and work, the pill fill being the hover cue.

**`/work/` is seven photo cards.** The zigzag two-column rows, visual
frames and Sprite-face embed are gone; each project is a
homepage-recipe card (photo, black scrim, kind, title, both paragraphs,
light tag chips, pill) with the three problem groups kept. Project
titles dropped to `h3` under the group `h2`s. Rev Log and Kilimo Pal
had no art: `~/Downloads` masters optimized to WebP in
`docs/assets/images/projects/` (2.8MB PNG to 209KB at 1280px, 157KB
JPEG to 74KB). The closing CTA band takes the Skybound backdrop plus
hero pill, scoped so the shared `#contact` hooks are untouched.

Asset lock `6.6` to `6.8` in two steps (shared CSS changed twice); blog
and tools generators re-ran idempotent, status re-stamped 8 Oct 2026,
voice and facts clean. Measured at commit: 33 pages, 1055 internal
links checked and 0 broken.

### Nanyuki card, Sprite rework, contact covers (after `6.8`)

**`/work/` is eight photo cards.** New Nanyuki Country Home card in group
1 after Neopolaris, same external-site recipe (`Live · Client build`,
`visit website` pill to `https://nanyukicountryhome.com/`): pitch, design
and build for a private Nanyuki holiday house, seven bedrooms for up to
16, WhatsApp and email enquiry flow with no booking fees. Cover from
`~/Downloads/nanyukicountryhome-cover.avif` (2400px, 313KB) converted to
`docs/assets/images/projects/nanyuki-country-home-cover.webp` (1600x900,
180KB). Hero count `Seven` to `Eight`. Sprite knowledge gained the second
client site; file at 8,116 against the 12,000 cap.

**`/sprite/` is a five-minute read.** The six-part technical case study
(~4,200 words: constraint, six rejected versions, internals, nine
metrics, faults, roadmap plus credits) became four short sections
(~680 words): what Sprite is, what he does, how he works, current state
with a three-item roadmap. Full build notes now live only in the README
and `cloudflare-worker/`, linked from the page. Hero carries the Work
card cover (`sprite-cover.webp`, 30KB) in a rounded figure cropped 5% by
a `scale(1.05)`. CTA trimmed to one hero-recipe `Start a project` pill;
`Back to work` removed, credits section dropped, CTA band plain to keep
the strict plain/soft alternation.

**`/contact/` has two photographic bands.** Hero takes the Skybound wind
farm (same photo as the homepage contact band, no new asset) as a
`page-hero--cover` in the services recipe, vertical gradient under
900px. The talk section takes `Futuristic Wildflower Meadow and
Biodome.png` (2.6MB) as `wildflower-meadow-biodome.webp` (1590px, 310KB)
under a `0.58` dark overlay, pills switched to the photo recipe. Call
glows light sky blue (`#87CEFA` via `talk-pill--call`); WhatsApp keeps
its green.

No shared CSS touched, asset lock stays `6.8`. Measured at commit:
33 pages, 1056 internal links checked and 0 broken (Nanyuki cover +1,
Sprite hero +1, CTA link removal -1; the two contact covers are CSS
backgrounds and uncounted), voice and facts clean.

### Corpus v2.0 rewrite, Essential Watch move (after `6.8`)

**`/codex/` is now Corpus, v2.0, formerly Codex.** The 11-item technical
rejection trail became 3 (ZIM direct, custom container, images), and the
shipped section is now the plain-language library model from the project
README: film (one SQLite roll per subject), projector (stdlib-only local
daemon, frozen v1 API), canvas (web page, hotkey, A to Z browse, shelf).
Audience stated on the page: students, remote researchers, self
sustenance, schools as reference source, plus local AI agents on the
same API. Metrics reframed to the v2 corpus: 13 rolls, 7.3M documents,
4.36B words, 33.9GB from 68.5GB of source. Hero figure uses
`corpus-hero.jpeg` from `~/Downloads` as `corpus-cover.webp` (1600px,
131KB), also on the home and work cards. URL stays `/codex/`, display
renamed, `og:image` points at the new cover. Closing CTA matches the
Sprite cleanup: single hero-recipe pill, `Back to work` removed.

**`/trek-watch/` moved to `/essential-watch/` and is indexed.** The
`noindex` placeholder became a rich preview written from
`github.com/luishowin/essential-watch`: calm thesis (attention is the
resource), three rules, spec v6 digest (42x36x9mm, 30g, 10 ATM, mono
OLED, nRF52840, Hall-effect input, 30-day target), emulator-first
method, outbound pills to the live site, emulator, hardware digest,
journal, and repo. Swimmer art from `~/Downloads` as
`essential-watch-cover.webp` (1600px, 154KB) on hero and work card;
`watch-render.jpeg` as `essential-watch-detail.webp` (1280px, 99KB) in
the spec section. Old slug kept as a meta-refresh stub (canonical to
the new URL, `noindex`), since Pages has no server redirects. All
inbound refs moved: work card, `sprite.md`, both `sprite.js` spots,
`check_voice.py` zone key, README structure note, sitemap entry
(`2026-10-09`). Workbench links stacked as vertical pills; closing
`Meanwhile` links converted to pills.

No shared CSS touched, asset lock stays `6.8`. Measured at commit:
voice clean, facts agree across 34 files, `sprite.js` parses,
status `--check` clean.

### Frontier Moto card (after `6.8`)

**`/work/` is nine photo cards.** New Frontier Moto card in group 1
after Nanyuki Country Home, same external-site recipe (`visit
website` pill to `https://luishowin.github.io/frontier-moto/`):
pitch, design and build for a motorcycle knowledge, equipment and
support hub for riders across East Africa, with guides library, used
market, spares shop and workshop. Kind line reads `Live · Design
and build` rather than `Client build`, since the footer credits
design work by name rather than naming a client. Cover from
`~/Downloads/frontier-cover.avif` (2400x1350, 169KB) converted to
`docs/assets/images/projects/frontier-moto-cover.webp` (1600x900,
80KB). Hero count `Eight` to `Nine`. Group 1 note `Both of these`
to `All of these`, which was already stale at three cards and is
now count-proof. Sprite knowledge gained the third client site;
file at 8,523 against the 12,000 cap.

No shared CSS touched, asset lock stays `6.8`. Measured at commit:
34 pages, 1061 internal links checked and 0 broken (Frontier cover
+1), voice and facts clean, status `--check` clean.

---

## Corrections to brief v2

| v2 says | Reality |
|---|---|
| Badges "in JetBrains Mono, an existing BEBEN token" | JetBrains Mono is not in this repo. The mono token is IBM Plex Mono. The reasoning holds, the font does not. |
| Add a "NEXT STEP" CTA | Already shipped, verbatim, on nine pages. The gap was a component, not the pattern. |
| Keep a "just email me" escape hatch, state a response time | Both already existed. |
| The About page, and "We're not cheating. We're resourceful." | Neither existed. v2's own architecture omits About too. |
| "Seven nav items" | Six, plus the logo. The only real delta is Blog to Journal. |
| Coordinates removed | They exist in **29 files in three encodings**. One grep finds one of them. |

v2 was **right** about the palette. `#F7F4F3`, `#141414`, `#E71D36`, `#FFC710`
all match real tokens exactly. Do not "fix" them.

---

## Not done

| # | Item | Why it matters |
|---|---|---|
| v2-7 | **Journal**: three columns (Teardown / Build log / Reference), rename from Blog | **Not a rename, a migration.** 32 files reference `/blog/`, plus `feed.xml`, the sitemap block and `build_blog.py`. GitHub Pages has no server-side redirects, so five indexed post URLs would break. The homepage build report and the `/work/` hero both say "blog", not "journal", and change with it. |
| v2-8 | **Shop**: Kenya-only, three products, Paystack | **Bigger than v2 admits.** The current page promises six *digital* products; v2 4.6 specifies *physical* goods with courier and Pickup Mtaani. That changes the product line, fulfilment and the legal position. Blocked on legal, see below. |
| v2-9 | Arcade UI overhaul | Tracked separately, blocks nothing. Now also named on the arcade case study as the oldest part of the product. |
| 9 | `/work/` page weight | The HTML is 33KB; the image payload takes it past 2MB. Regrouping by problem did not change the payload. |
| 9 | ~19MB of unreferenced images in `docs/assets/images/` | Caution: the hero webp scores zero on a filename grep because every reference is percent-encoded. A naive cleanup deletes a live asset. The four banner PNG masters that used to sit here are gone, which was the easy 11MB because their provenance was known. What is left is four cover PNGs and the rest of the pile, and none of it can be removed on a grep alone. |
| 9 | The summer banner is the odd one out | The other eight are 760px WebP in `banners/`. Summer alone is `sprite-profile-banner.jpg`, 34,478 bytes at a different provenance and aspect. Now published as a known fault on the Sprite case study rather than only tracked here. |
| 9 | Eight meta descriptions over 160 characters | They truncate in results. All predate this work; the homepage one was fixed with the voice pass. |
| 9 | The arcade cache name is bumped by a comment | `sw.js` says "bump CACHE on EVERY commit that touches docs/games/**" and nothing enforces it. Cache-first means a missed bump serves a stale game to every installed player. The precache list is hand-typed for the same reason. Both are now published as faults on the arcade case study, with the fix named. |
| 9 | `.back-to-top` is a 29.6px target | Found while fixing `.footer-nav` next to it. Clears the WCAG 2.2 AA minimum of 24px and misses the 44px the footer links now hit, so the two sit inconsistently in the same corner. |
| B | Legal | Parked in `legal-draft/`. See `legal-review.md`. |

## Needs the owner, not the codebase

1. **Four prices on `/services/how-we-work/`.** Care, Care + credits, the
   on-request rate, and the wind-down fee, all showing `Price TBC`. v2 gives
   only a 5 to 10 percent of build cost heuristic.
2. **The Cloudflare Worker is deployed and current** as of 9 September 2026, and
   no longer needs a visit when Sprite's facts change: edit `docs/sprite.md`,
   push, and it is live within five minutes. Re-paste
   `cloudflare-worker/sprite-proxy.js` only when that *file* changes, which now
   means personality, contact details, the linking rules or the model. Leave the
   `MODEL` variable unset unless overriding the 120b default.
3. **Formspree dashboard:** restrict allowed domains to `bebendesign.com` and
   `www.bebendesign.com`, and turn on submission notifications. The free tier
   caps at 50 a month and fails silently once hit.
4. **Advocate review** before any of `legal-draft/` is treated as contractual.
   The highest-risk item is the 25% cancellation fee, which risks being struck
   as a penalty. v2 section 6 adds six more clauses to draft: retrofit
   exclusion, the content-versus-structural definition now published on
   `/services/how-we-work/`, retainer scope and credit expiry, wind-down terms,
   account ownership, and AI-assisted production.
5. **Consumer terms before the shop launches.** Undrafted, and now larger: v2
   moves the shop from digital downloads to physical goods, which needs terms of
   sale, a refund and returns position, and shipping terms.
6. **Codex needs something verifiable.** Publishing the schema and one small
   sample file would let a reader confirm the page's central claim. This is now
   published as a fault on the Codex page itself, under *what is still wrong*,
   so the page names its own weakness rather than waiting for a reader to.
7. **A LinkedIn URL, if there is one.** The homepage JSON-LD claimed
   `linkedin.com/beben.design`, which returns 404, as does
   `linkedin.com/company/beben-design`. It has been removed from `sameAs`
   rather than left as a false claim. Instagram and Behance were verified and
   are now linked in every footer. Give me the real URL and it goes back in
   both places.
8. **Four prices are still `Price TBC`.** Unchanged by this run, and repeated
   here because it is the oldest open item on the list.

---

## Verifying a change

```
python3 -m http.server 8123 --directory docs        # local preview. Port matters:
                                                    # the Worker's CORS allowlist
                                                    # has 8123, so any other port
                                                    # gives Sprite's offline replies

python3 scripts/check_voice.py                      # voice zoning, banned words
python3 scripts/check_facts.py                      # the coordinates, email and city
                                                    # agree in all three spellings
node --check cloudflare-worker/sprite-proxy.js      # the Worker parses before pasting
node --check docs/assets/JS/sprite.js

python3 scripts/build_tools.py                      # all three generators are idempotent:
.venv/bin/python scripts/build_blog.py              # a run against unchanged sources
python3 scripts/build_status.py                     # must leave the tree clean
git status --short

python3 scripts/build_status.py --check             # fails if the homepage panel has
                                                    # drifted from the measurements

grep -rhoE '(index|sprite)\.(css|js)\?v=[0-9.]+' docs scripts --include=*.html | sort -u
                                                    # must return exactly one version
```

`build_blog.py` needs `markdown`: `python3 -m venv .venv && .venv/bin/pip install markdown`.

### Arcade removals + hub brightness (11 Oct 2026, cache `v18`)

**Mines and Rockfield removed.** `docs/games/mines/`, `docs/games/rockfield/`
and their `icons/games/` PNGs deleted; hub cards, all four `sw.js` precache
entries, and `'mines'` in the `arcade.js` `SLUGS` array (rockfield was a
prototype, never listed) removed. Hub label and `CACHE` moved `v17` to `v18`
in lockstep; the old `v15` hub label drift is closed. Homepage counts moved
20 to 18 games in both spots. Verified: hub 200 with zero console errors,
both deleted slugs 404, voice/facts clean, status re-stamped (`games 18`).

**Prototype cards uniformly bright.** The `.game-card--soon` `0.72` opacity
(brightening only on hover) dimmed all 8 prototype cards starting at
rockfield. Rules deleted; the 7 remaining prototype cards paint at full
brightness like the live grid. Same `v18` bump, no extra release.

Arcade is now 18 games: 11 live, 7 prototypes.

### Batch 2: snake picker, void anti-camp, solitaire fixes (11 Oct 2026, cache `v22`)

**Snake speed picker.** `snake/index.html` had hardcoded `START_STEP=120`.
Now Slow (160/90ms) / Normal (120/60) / Fast (85/42), same checkers-style
overlay picker, persisted in `localStorage`, shown on boot and on replay.
Eating still accelerates toward the speed's floor. Verified live with a real
click: picker shows, Fast saves, game runs, zero console errors.

**Void Dodger anti-camp.** Score was pure survival (`dt*10`), spawns uniform,
so edge-sitting farmed points. Now ~45% of roids spawn near the ship and most
drift toward it; survival trickles at `dt*5` while a near-miss (roid passing
within 52px of the ship) pays +15 with a light haptic. Verified live: 030
after 6s unattended, roids visibly converging on the ship, no errors.

**Solitaire Sprint hardening (kept simple, per owner).** Three fixes: Diamonds
rendered black and Clubs red (suit-index swap, card + empty-slot tint now
red for Hearts/Diamonds); redeal reversed the deck order (`reverse()` dropped,
draw order now stable across a full 52-card recycle, verified by drawing all
52 twice and comparing); waste top was a mouse-only `div`, now focusable with
Enter/Space. Illegal taps still shake + `denied` (verified: Q♦ on empty
foundations stays put, score 000); legal play verified (A♦ to foundation,
score 015).

Cache `v18` to `v22` across the batch (one bump per edit round, hub label in
lockstep). Dev note: the local `python http.server` sends no cache headers,
so the test browser's heuristic HTTP cache kept re-poisoning reinstalls with
pre-edit bytes (diagnosed via cached response `Date` headers). Verified final
bytes through the Cache API before playtesting. Production serves real cache
headers, unaffected; no product change from this.

### Five Letter word game (11 Oct 2026, cache `v24`)

New live game at `docs/games/five-letter/`: six tries to guess a hidden
5-letter word, green/gold/dark tiles, on-screen + physical keyboard, key
colour tracking, resume-in-progress via `localStorage`, streak persisted and
submitted to `Arcade.scores` (hub BEST chip shows best streak). 641-word list
validated by script (all 5 letters, unique); 17 six-letter slips caught and
removed during authoring. Hub card in the live grid (12 live now), `SLUGS`
entry, icon drawn with PIL (WORDS/GUESS tiles), precache entries, homepage
19 games. Verified live: invalid word shaken and rejected, MONEY vs FUNNY
paints miss/miss/hit/miss/hit, win panel "SOLVED IN 2 OF 6 · STREAK / BEST 1",
replay deals a new word, hub BEST 1 chip, zero console errors.

Two wasted bumps (`v23` precached a stale hub) from the same dev-cache cause
above: prime-then-bump discipline fixed it, `v24` verified byte-level through
the Cache API (hub=v24 with card, all games NEW) before playtesting.

### Smarter checkers bot (11 Oct 2026, cache `v25`)

`checkers/index.html` AI was random-move with a jump preference. Now a
depth-2 minimax with alpha-beta over the existing single-move rules: material
(man 100, king 140) plus light advancement, home-rank guard and centre terms,
with a small jitter so lines vary. Also fixed two small things on the way:
AI captures now count to `caps.light` and play the capture sound (previously
silent and uncounted). Verified live: full player-move/AI-reply round trip on
canvas with real pointer events, status back to "Your move", zero errors; and
in node: free capture taken over a quiet move, opening search ~1ms against
the 550ms think pause. Prime-then-bump held, no wasted versions this time.

### Wave Rider Edge-ify (11 Oct 2026, cache `v26`)

`wave-rider/index.html` was a sine-wave-follow prototype with the rider
locked at one x. Rebuilt as a top-down endless surfer: roam anywhere by drag
or arrows/WASD, rocks and bobbing buoys stream in from the right, stars pay
50, rare hearts add a life up to 5, speed ramps 130 to 340, 3 lives with
2s invulnerability. Same shell (score submit, pause/resume, HUD). Verified
live holding Right+Down: surfer roams, water/foam/rocks/buoys/stars all
paint, score ticks, zero console errors. Prime-then-bump held (primed both
files uncontrolled before bumping).

### Powder Run snowboard runner (11 Oct 2026, cache `v28`)

New live game at `docs/games/powder-run/`, alto-style: endless procedural
slope (smoothed random walk, chasms, rocks, coin arcs, pennant bunting),
hold to jump higher, hold in air to backflip (+100 landing bonus, bad
landings crash), sunset gradient with parallax snowcaps. Live grid now 13,
homepage 20 games. Verified live: clean riding render, jump run ending in a
rock crash with correct game-over panel and BEST 64, hub BEST 64 chip.

Caught by screenshot before shipping: the first build read `view.h` once at
reset, but the stage grows after first layout, so the slope rendered near
the top of a tall canvas. Fixed by rescaling stored heights when `view.h`
changes (same class of issue void-dodger/wave-rider snap around). Cost one
extra bump (`v27` broken layout, `v28` fixed).

### Super Hop platformer (11 Oct 2026, cache `v30`)

New live game at `docs/games/super-hop/`, mario-style single course:
104x15 ASCII tilemap (script-validated: uniform rows, pits at 22-25/46-49/
70-73, all enemy/stair/flag footing checked), ?-blocks and bricks, floating
coins, patrolling spiky crawlers with edge detection, flagpole finish with
time bonus, 3 lives, coyote time + jump buffer + jump cut, touch buttons on
mobile. Live grid now 14, homepage 21 games. Verified live (run+jump: coin
bump, three pit deaths into the game-over panel, no errors) and by a node
sim harness driving the real update loop: 32s run with 3 stomps, 2 coins,
400 pts game over; teleport-to-flag run gives COURSE CLEAR +995 bonus.
Root-scope priming (outside `/games/`, immune to worker interception) is now
the fixed discipline; `v30` verified NEW throughout, no waste.

### Pocket Putt minigolf (11 Oct 2026, cache `v31`)

New live game at `docs/games/pocket-putt/`, imessage-style: 15 holes
authored (open, corridor, dogleg, island bridge, sand, pinball, ring,
gap, slalom, moat, bank shot, cross, pillars, lake, gauntlet), 5 drawn at
random per round, drag-back-from-ball aiming with arrow + power, wall bounces
at 0.72 restitution, sand traps, water hazards (+1 stroke, ball replaced),
lip-outs above 330 px/s, max par+5 pickup, per-hole panels and a final
total-vs-par card submitted lower-wins. Also tagged the three new games plus
the rebuilt Wave Rider with in-game Beta chips (checkers precedent). Live
grid now 15, homepage 22 games. Verified by a node sim driving the real
pointer handlers: hole-in-1 via drag path, wall bounce, splash recovery,
full 5-hole round to +19 with a dumb policy. Live: boot, real putt (H1 1),
zero errors. Screenshots were unavailable (desktop window hidden), so no
visual pass this time; render follows the same canvas patterns as the rest.
Root-scope priming held, `v31` verified NEW, no waste.

Current state, all of it measured rather than remembered: 33 pages served
excluding the arcade plus `404.html`, 30 sitemap URLs, 1075 internal references
resolve and 0 break (1055 before the mines/rockfield removal, 1047 after,
+7 with the Five Letter hub card and game page), all JSON-LD valid, no duplicate titles or descriptions, no
em dashes in visitor-facing copy, voice clean, facts agree across 33 files, and
one asset version everywhere (since moved to `6.9`).

The link figure moved 965 to 1033 with the arcade gameplay pass above: the
status stamp predates the hub's growth from 12 to 20 games, so the arcade's own
internal links were counted for the first time since. The figure is lower than
the 837 recorded before that because the checker now strips script bodies
first. A URL a page assembles in JavaScript is not a link, and counting the
arcade's `'./' + last + '/'` as a broken one is how you end up publishing
"2 broken links" about a site that has none. It moved 1033 to 1048 with
the services-list pass: the bento cards carried no links, and each of
the six new list rows links to a detail page. Same-page `#proj-*`
fragment links from the short-lived project pager were never counted.

### Business Intelligence page (12 Oct 2026)

**New `/business-intelligence/` service landing.** `docs/business-intelligence/index.html`,
scaffolded from `/contact/` (verbatim nav, footer, theme scripts, no nav item
marked active). Three sections only: a `page-hero--cover` over the supplied
blue eye macro (`~/Downloads/Hyper-Realistic Blue Eye Macro Portrait.png`,
1270px, published as `docs/assets/images/business-intelligence-eye.webp`,
184KB, left-weighted gradient at `72% 62%` so the iris stays visible), a
`section--soft` with the three mandated categories in the shared
`.grid`/`.service-card`, and the shared `.next-step` band as the closing CTA.
Both CTAs are hero-recipe pills to `/contact/?service=business-intelligence`.
Scoped `<style>` only; `index.css`/`index.js` untouched, asset lock stays
`6.8`.

**Contact integration is hidden context, not a second form.** `/contact/`
gained 16 lines: `?service=business-intelligence` retitles the hidden
`_subject` and prefixes the triage-assembled brief with an `Interest:`
line the visitor can still edit. No new field, no validation change, links
without the parameter behave identically (verified in headless Chrome both
ways, zero console errors).

**Voice: rephrased, not exempted.** The mandated `We/Tell us/We'll/Let's`
and `solution` fail the selling zone, so the page ships second-person
paraphrases with the same meaning (`purpose-built tool`, `The right problem,
solved properly.`). `business-intelligence/` added to `ZONES`; checker clean.

**Homepage AI pill remapped.** `Put AI to work.` pointed at `/services/`
because no dedicated page existed; it now points at `/business-intelligence/`.
Copy and blue hover untouched. Status stamp unchanged (a link swap moves no
counts).

Measured at commit: 35 pages, 1103 internal links checked and 0 broken,
voice clean, facts agree across 35 files, one asset version (`6.8`).
`sitemap.xml`, `llms.txt` and `sprite.md` (8,779 chars against the 12,000
worker cap) each carry the new page. Live Formspree submission not tested.

### Theme toggle, navbar, service cards (asset lock `6.9`)

**Toggle ring.** Light mode's theme toggle border is `#dedede` (dark keeps
`#3F3F3F`); the mobile override that forced `rgb(151, 151, 151)` now matches.
The tool shell carries its own standalone `#theme-toggle`, so it got the same
rule and the four tool pages were regenerated.

**Active nav link.** It is `#ff001d` and carries brackets — `[ SERVICES ]` —
generated in CSS (`::before` / `::after`), so all 32 pages get it without a
markup edit. Hover keeps `--highlight-text` and no longer underlines; the
active link keeps the brackets and loses its underline. Desktop nav only; the
mobile menu is untouched. Note: `#ff001d` measures ~3.97:1 on the light nav,
under AA for that text size — recorded so nobody "fixes" it back.

**Service catalogue is filled cards.** The six `<article>` rows on
`/services/` are now 280px tall with a `--bg-soft` fill, 1px border, square
corners and 30px between cards, the copy condensed (smaller serif names,
tighter tagline and aside). `// Before you commit` takes the same `--bg-soft`
fill; the inverted custom-scope band stays transparent. Detail pages are
unaffected (the rules are page-scoped).

Asset lock `6.8` to `6.9` in lockstep across the 30 docs pages and two blog
templates; both generators re-ran idempotent.

### Arcade batch (cache `v32`)

**Super Hop had a real bug.** The level is 15 rows (480px) tall, but
`fitCanvas` caps `view.h` at 350px (~230px on a phone) and the camera only
scrolled horizontally, so the grounded player drew *below* the canvas and
appeared only mid-jump. A vertical camera now eases the player into the lower
third; the world layer rides it on a single translate. The player body draws at
y262–274 inside a 350px canvas (checked across 240 frames; the gaps are the 2s
spawn blink).

**Pocket Putt.** Water is now organic jittered polygons (point-in-polygon)
instead of rects; the aim guide is 1.5px with an arrowhead; the per-hole
`N strokes · par N` line is smaller and single-line; the flag climbs the pole
as the ball nears; a drag captures the pointer so a ball on the edge can still
be pulled past the green; and three non-rectangular holes were added — Atoll
(bumpers over a lake), Zigzag (angled walls), Pinwheel (crossed walls + a
bumper). All verified rendering; 8 of 8 runs survive past 3s.

**Wave Rider.** Circle rocks became irregular islets; some carry a ramp that
launches ~1s of air-time, during which the surfer clears the new coral
hazards. Buoys gained expanding ripple rings, and the surfer is redrawn as a
rider in shorts on a board. Verified: ramps fire, air-time is immune, coins
still collect.

**Powder Run is now Dune Surf.** Display name and slug both moved
(`/games/dune-surf/`, icon, hub card, `sw.js` precache, `SLUGS`). The canvas is
16:9 landscape; the physics float and glide rather than pop; the rider is a
tiny dude with a red scarf on a board; rocks, cacti, crevasses and low-flying
birds are the hurdles; and the background is four parallax bands receding
toward a visible setting sun. The old best-score key resets.

**Five Letter rebuilt as a mini crossword.** The Wordle-style colour feedback
is gone: it is now 5×5 interlocking minis with across and down clues at the
bottom (grids found by search over the old word list, clues hand-written), the
on-screen keyboard kept, and a row or column glowing green when its word is
solved. Solving all entries advances the streak and loads the next puzzle.

Cache `v31` to `v32` with the hub label in lockstep; all 57 precache entries
and the 15 `SLUGS` resolve. Verification used an in-page harness that re-runs
each game's own script against the real canvas — the desktop window was hidden,
so `requestAnimationFrame` was throttled and live screenshots were blocked. All
22 game scripts parse, and canvas captures confirmed each game's render.

### Website Audit page (pre-existing, committed here)

`/services/website-audit/` (491 lines) and its services-hub row, meta
description, JSON-LD `serviceType`, sitemap URL, `llms.txt` and `sprite.md`
entries were sitting uncommitted in the working tree from an earlier session;
this commit publishes them. Voice clean, and the page links only shared assets
that exist.

### Arcade batch (cache `v33`)

**Five Letter rebuilt again — now 13 UK-English crossword sets.** The previous
641-word Wordle-style list was replaced with 13 valid 5×5 mini-crossword grids
(each grid: 5 across + 5 down, all dictionary words, zero repeated answers
across sets, UK spellings throughout). Solve all 10 entries for "SOLVED",
streak persists and submits to `Arcade.scores`. The win panel now offers a
**Next** button (loads a new puzzle from a shuffled deck) alongside Replay and
Hub; `Next` replaces the old Replay label. Bottom note reads "All clues in UK
English." Hub card description corrected to "A mini crossword."

**Super Hop renamed Safari Hop, savannah reskin.** Slug moved
(`/games/super-hop/` → `/games/safari-hop/`, with a meta-refresh stub at the
old slug). Title/score slug/`SLUGS`/hub card/precache/score-key all renamed;
best score carries over from the old slug. Canvas art reskinned: explorer in
safari hat, light shirt, beige shorts, brown boots running across dry savannah
tiles with blue sky and acacia trees; lions replace crawlers (tawny body, dark
mane, edge-aware patrol); baboons perch on tree canopies; a vulture crosses the
sky periodically (ambient, harmless). Hurt label changed from "Caught by a
crawler" to "Caught by a lion."

**Chess pieces redrawn as canvas vectors.** Replaced `fillText`/`strokeText`
font glyphs (U+265A–U+265F) that rendered inconsistently on mobile — black
back-rank pieces read as white outlines, white pawns fell back to black — with
hand-drawn canvas paths: solid white fill with dark rim on light squares,
solid mid-slate (`#2A3049`) fill with light rim (`#C7D2EA`) on dark squares, so
both sides read correctly at any size. Queen dots, knight eye and bishop slit
cut in the rim colour. Board `#39405E`/`#151828` and move hints unchanged.

**Six hub icons regenerated.** `dune-surf`, `five-letter`, `paddle-duel`,
`pocket-putt`, `star-swarm` and `safari-hop` backgrounds stripped via `rembg`
to transparent frameless 256×256 RGBA PNGs, matching the existing hub cards;
`super-hop.png` deleted.

Cache `v32` to `v33` with the hub label in lockstep; all precache entries
resolve. The local `python -m http.server` test caveat still applies
(heuristic HTTP cache can serve stale bytes until the Cache API is verified).

### Website Audit page (pre-existing, committed here)

`/services/website-audit/` (491 lines) and its services-hub row, meta
description, JSON-LD `serviceType`, sitemap URL, `llms.txt` and `sprite.md`
entries were sitting uncommitted in the working tree from an earlier session;
this commit publishes them. Voice clean, and the page links only shared assets
that exist.

Measured at commit: 36 pages, 1135 internal references checked and 0 broken,
voice clean, facts agree across 36 files, one asset version (`6.9`), status
`--check` clean, all JSON-LD valid.

### Private tools: EXIF, checksum, text diff (20 Oct 2026)

**Three private-pillar tools went live.** `/exif-stripper/` (05),
`/checksum-verifier/` (06) and `/text-diff/` (07) are generated from
`content/tools/` with no third-party code. The registry order now puts the
three live cards before JWT Decoder and Passphrase Generator.

**EXIF reads four containers.** The page carries its own TIFF, JPEG, PNG,
WebP and ISOBMFF/HEIF parsers. It surfaces GPS coordinates, body and lens
serials, owner, artist, copyright, capture times, software, orientation,
maker notes, thumbnails, and XMP/IPTC presence. JPEG, PNG and WebP copies are
rebuilt without metadata and without re-encoding; JPEG keeps ICC and can
transplant only the orientation tag. HEIC/HEIF has no safe rebuild path in
the browser, so metadata extents are zeroed and the items retyped in place.
The image extents stay byte-identical and the file size does not change, which
the page says. The supported formats are listed at the bottom.

**Checksum uses Web Crypto.** SHA-1, SHA-256, SHA-384 and SHA-512, with
auto-detection from the pasted value, normalisation of `sha256:` and
`sha256sum`-style lines, and a match/mismatch verdict. MD5 is not offered
because the browser crypto API does not compute it.

**Text diff is line plus word.** Two panes, a single-scroll side-by-side
table, word-level spans inside paired changed lines, ignore case and
whitespace, swap, copy changes and clear. It uses LCS with prefix/suffix
trimming and guards for oversized inputs; file loading stops at 2 MB. Nothing
is written to localStorage.

**Build and checks.** `content/tools.json` carries the three entries and
`scripts/check_voice.py` lists the generated pages as generated. The build
refreshed the grid, sitemap, `llms.txt` and `sprite.md`; `docs/index.html`
was re-stamped by `build_status.py`. Measured at commit: 39 pages, 1165
internal links checked and 0 broken, 7 tools, 23 games, voice clean, facts
agree across 39 files, `build_status.py --check` clean, `build_tools.py`
idempotent, all three tool scripts parse, and `git diff --check` clean. The
three pages were exercised in Chrome with real JPEG, PNG, WebP and HEIC
files; stripped outputs were checked with `exiftool` and Pillow, HEIC image
extents compared byte-for-byte, and checksum results compared with
`sha1sum`, `sha256sum`, `sha384sum` and `sha512sum`.

### Arcadia icon + install name (21 Oct 2026, cache `v34`)

**New install icon.** The black cabinet icon is replaced with the controller
artwork supplied as `arcadia-icon.jpeg`. `rembg` strips the baked-in
checkerboard, the alpha is trimmed and defringed, and the controller is
centred on Nintendo red `#E60012`. The source lives at
`scripts/assets/arcadia-icon.jpg`; `scripts/make_arcade_icons.py` now
regenerates the set. `icon-192.png` and `icon-512.png` are the `any` icons at
82% width; new `icon-maskable-192.png` and `icon-maskable-512.png` sit at 74%
so Android's 80% safe circle never clips the art. The 180px Apple touch icon
stays opaque.

**Install name is title case.** Manifest `name` is "Arcadia by Beben Design",
`short_name` is "Arcadia", and every arcade page's
`apple-mobile-web-app-title` now says "Arcadia". The visible ARCADIA wordmark
and page titles are unchanged.

**Cache `v33` to `v34`.** The two maskable icons joined the precache list and
the hub label moved in lockstep. All five icons measure exact size and are
opaque RGB; the manifest parses.

### Site copy rework (23 Oct 2026)

**Positioning.** The site now leads with the business buyer, one voice (first
person singular), fixed prices from $250 USD, and a 20-business-day standard.
The AI marketing sections are held for the next pass. Sprite and Kilimo Pal
remain live but are not promoted from Home, Services or Work.

**Architecture.** Services is one page with three offers, terms, promises and
FAQ; the seven old service URLs are redirect stubs into its anchors. Work is
three client projects linking to live sites. Tools became Labs at `/labs/`,
with `/tools/` as a redirect; the page groups Free tools, Apps and Experiments,
shows built cards only, and generates one "Next up" line. Shop is hero plus
waitlist. Blog is Latest plus a two-lane filter and ten posts, five buyer notes
and five build notes. About is new at `/about/`.

**Shell and facts.** Nav order is Services, Work, Labs, Shop, Blog, Contact,
with a Start a project pill. Footer has the tagline, Westlands and email, the
Luis Howin Maina credit and one copyright line. Fonts are self-hosted WOFF2 in
`docs/assets/fonts/`; the Google Fonts links and the privacy processor entry are
gone. All shared assets are `?v=7.0`. `check_voice.py` now allows I and fails
we/our/us/the studio/the team; it also keeps "no aggressive sales pitch" on
Contact only. `check_facts.py` no longer requires coordinates on every page.

**Checks at this pass.** 46 pages, 1,275 internal links checked and 0 broken,
125 KB of CSS and JavaScript, 0 JS deps, 0 analytics, 0 cookies, 7 free tools,
23 games, 3 client projects, 10 blog posts. Voice clean; facts agree across 46
files; `build_tools.py` and `build_blog.py` idempotent; `build_status.py`
re-stamped the measured block. The Cloudflare Worker prompt now points at
`/labs/` and `/about/`; it still needs a manual deploy outside this repo.

### Move ticker and /new-home/ (28 Oct 2026, assets `7.1`)

**The announcement is one component.** A yellow strip sits above the fixed
nav on every page that loads `index.css`: 34px tall, `#FFC710` on `#141414`
(11.8:1), one line in IBM Plex Mono, and a slow marquee. The track holds two
identical groups, each carrying four copies of the line and a trailing gutter,
with `min-width: 100vw` and `space-around` for ultrawide screens. Half the
track is therefore exactly one group, so `translateX(-50%)` loops with no seam
at any window width. Four copies per group are deliberate: one copy per group
left wide blank stretches between passes on desktop. Hover, focus and a 48px
pause control stop it, the copy is `aria-hidden` with one label on the link,
and `prefers-reduced-motion` removes the animation and the control, then
centres a single copy.

**Offsets moved to `--chrome-height`.** The nav now starts at
`--ticker-height`; `main`, the mobile overlay, `section[id]` and `article[id]`
scroll margins (the three services offers are articles) and the hero grid
alignment all clear both bars. The ticker's focus ring is black, not the brand
red, which measures about 2:1 on yellow.

**Coverage is deliberate.** 18 static pages, the 11 generated blog pages (via
the two templates) and the new page carry it: 30 files. The 7 generated tool
pages are excluded because they are standalone files with their own inline
styles, and a dated announcement would go stale in an offline copy. The two
client previews and the redirect stubs never load the shared assets.

**`/new-home/` is the explanation.** Four reasons, a changes/stays split, three
plain small-print rows and one CTA. It never mentions domain cost, renewal fees
or the price of anything. The reasons are the widening scope: client websites,
then subscription software, then a small physical range, so the address needs
room beyond the word "design". The page says the old address points here while
it stays live, not that it forwards forever, because the old domain may be
allowed to lapse. It is in the sitemap, the voice checker maps it to the
selling zone, and `sprite.md` gained a "The move" section so Sprite answers
consistently.

**Checks.** 47 pages, 1,336 internal links checked and 0 broken, 131 KB of CSS
and JavaScript, 0 JS deps, 0 analytics, 0 cookies, 7 tools, 23 games, 3 client
projects, 10 posts. Voice clean, facts agree across 47 files,
`build_status.py --check` clean, all four shared assets read `7.1` exactly
once per page, and the generators stayed idempotent. Marquee movement, the
pause control, focus pause, reduced-motion stillness, the mobile menu and the
new page were exercised in a browser; ticker movement and reduced-motion
stillness were also compared as pixel diffs between two headless captures.

**Not in this pass:** `docs/CNAME` still says `beben.design`, and no canonical,
`og:url`, DNS or email changes were made. The actual switch is an owner task:
register and point `bebendesign.com`, set `CNAME` to it, update canonicals and
`og:url`, forward the old domain, and add the new origin to Formspree's
allowed domains and the Worker's CORS allowlist.

### Dark by default (28 Oct 2026, assets `7.3`)

**Dark is the first-visit default, not the OS setting.** The pre-paint
bootstrap on all 37 themed pages and in the three templates now sets `dark`
when `beben-theme` is missing or holds anything other than `light`/`dark`.
`<html>` is hardcoded to `data-theme="dark"` so no-JS visitors and the
storage-blocked path also land on dark, and both `index.js` and the standalone
tool pages use the same fallback. A saved light choice still wins and still
persists; the toggle, its labels and the token blocks are unchanged.

**The moon reads a shade deeper.** Its gradient start moved from `#B0C9EC`
to `#93ADCE`, so the crescent sits a little darker on the dark pill; the
geometry, gradient angle and near-black end are unchanged. That is a markup
edit on all 37 pages, the three templates and the unused
`assets/icons/moon.svg` export. It keeps about 8.4:1 against `#141414`.

**Version bump.** `index.js` and `index.css` changed, so all four shared
assets moved `7.1` to `7.3` in one pass. `docs/CNAME`, canonicals and the
domain move are untouched.

### Brand accent is pink (28 Oct 2026, assets `7.5`)

`--highlight` and `--highlight-text` both moved to `#FF2D6A` in both themes,
replacing the red pair (`#E20531`, with `#B81124` on light and `#F04458` on
dark for text). Measured against the real surfaces: 3.30:1 on light `--bg`,
3.13:1 on light `--bg-soft`, 5.12:1 on dark `--bg`, 4.74:1 on dark
`--bg-soft`. Fills, large display text and focus rings clear 3:1 everywhere;
normal-size pink text on light surfaces sits below 4.5:1, which is now a
deliberate compromise rather than the old accessible-variant split. `.hero`
still remaps both tokens to yellow. The standalone tool pages keep their own
`--accent` red and `sprite.css` keeps its `#E20531` fallback; neither token
was in scope.

**Active nav link is yellow.** `.menu li a.active` moved from the old hot red
(`#ff001d`) to `#FFC710`, matching the ticker. On the dark nav that is 11.8:1;
on the light nav the same yellow is only about 1.4:1, so light mode uses
`--yellow-text` (`#806200`, 5.26:1) instead. The brackets and the rule from
the older nav entry are otherwise unchanged. A literal `#FFC710` in light
mode is a one-line revert if that is preferred.

### Sprite 2.0: standalone repo and Figma rebuild (5 Nov 2026, assets `8.3`)

**Sprite now has a public home.** The widget, emotion controller, Worker and
Figma references live at `github.com/luishowin/sprite` under MIT, with a live
playground at `luishowin.github.io/sprite`. The files in
`docs/assets` are vendored copies; the standalone repo is the source of truth
and can be developed independently of this site.

**The widget was rebuilt to the Figma exports.** The pill is 57px with a 36px
avatar. The panel is 457×664 with a black inset SPRITE header, a green status
dot, mono type, `#212121`/`#424242` message bubbles and a black composer. The
seasonal banner was removed from the widget; its image assets remain in place.
The face is now SVG: `#FFBF00` circle, two vertical black pill eyes and a
minimal mouth. The message mini-avatars were removed.

**Expressions are a first-class system.** `SpriteEmotion` owns twelve states,
priority-based interruption, temporary and persistent expressions, random
4–7s blinking with double blinks, idle glances, sleeping/waking, reduced motion
and page-visibility pausing. The offline dialogue intents and the live Worker
now feed the face. The Worker returns `{ reply, emotion }` by parsing and
validating a hidden emotion tag; older Workers still fall back to `smiling`.

**A development playground exists at `/dev/sprite/`.** It is unlinked, noindex,
blocked in `robots.txt`, and gated to localhost or `?dev=1`. It includes the
twelve-state sheet, geometry sliders, animation playback, idle timing and
reduced-motion emulation.

**Asset lock.** All four shared assets moved `7.5` to `8.3` across the 32 pages
and two templates that load Sprite. `index.css` and `index.js` were not
otherwise changed.

### Sprite chrome pass (5 Nov 2026, assets `8.3`)

**TTS control removed.** The speaker button is gone from the panel header and
the active yellow icon with it. The browser speech-synthesis path stays in
`sprite.js` but has no UI until a good free voice model is chosen; `toggleTTS()`
is guarded to do nothing while the button is absent. The `/sprite/` feature
list now says voice output is paused rather than claiming she speaks.

**Interactive yellow removed.** The widget's `--sw-accent` yellow is gone.
Focus rings are neutral white, link hover is light grey, and the dev playground
switches its UI accent to white. The face keeps `#FFBF00`; it is the only
yellow left in the character.

**Chat edges blur.** A `.chat-viewport` wrapper carries masked
`backdrop-filter` strips at the top and bottom of the scroll area. The top
strip appears only after scrolling; the bottom appears only while content
remains below. A gradient fallback covers browsers without `backdrop-filter`,
and reduced motion removes the fade transition. The first and last messages
stay sharp at rest.

**Asset lock.** All four shared assets moved `8.2` to `8.3`.

### Arcadia icon + asset diet (7 Nov 2026, cache `v35`)

**New install icon.** The controller artwork is replaced with the supplied
full-bleed joystick photograph (`~/Downloads/arcadia.jpg`, 688×694), now at
`scripts/assets/arcadia-icon.jpg`. `scripts/make_arcade_icons.py` is simpler:
it center-crops the near-square source, resizes, and quantises to a 256-colour
palette. The `rembg` cutout, the checkerboard defringe and the 82%/74% padding
fractions are gone, as is the Nintendo red `#E60012` background. The two
`maskable` files are the same full-bleed square because Android supplies the
safe circle; the joystick sits inside it. All five icons regenerate from the
script (Pillow only), and the set dropped from 391KB to 258KB. The 180px Apple
touch icon is still fully opaque.

**Precache diet: 3.00MB to 1.332MB.** Every game page stays in the precache, so
the offline promise is unchanged: 57 entries including all 22 game pages, the
`super-hop` redirect, all 22 card icons, all five heroes, the hub shell and the
pixel font.

- The 22 game-card icons became 256×256 WebP at quality 90: 1,710KB → 429KB.
  Their `.png` originals were deleted; the `<img>` tags and precache list point
  at `.webp`.
- The five hero WebPs were re-encoded at quality 78, same dimensions: 550KB →
  472KB.
- The 512px and maskable app icons (210KB) are no longer precached. Only the OS
  install surface fetches them; no page paints them. The 192px favicon and the
  Apple touch icon remain cached.
- App icons are palette PNGs: 95KB at 512px instead of ~200KB as RGB.

**Dead files removed.** `docs/games/icons/games/alt/` held four unreferenced
variants (`blockfall--sticker`, `mines--red`, `star-swarm--glass`,
`star-swarm--sticker`, 431.7KB) and was deleted after a repo-wide reference
check. `docs/games/fonts/OFL.txt` is unreferenced but stays: it is the font
licence. `docs/games/super-hop/` also stays: it is a 447-byte redirect stub to
Safari Hop, still precached so old links and the old score key resolve offline.

**Cache `v34` to `v35`.** The hub label moved in lockstep. README now records
the full-bleed icon, the WebP card-icon rule, the intentionally uncached 512px
icons, and a corrected "adding a game" checklist (the hub's inline `ICONS` map
no longer exists). The published `/beben-arcade/` case study was refreshed to
match: precache 60 → 57 entries, total 3,588,286 → 1,623,504 bytes, 3,504 →
1,585 KB, its "inline icon map" line now names the 256px WebP card icon, and
the stale "12 games" metric now says 23 folders.

### Homepage set pieces, dark default, repo clean-up (11 Dec 2026, `home.css` 10.3, `site.css` 9.3)

Shipped in `353d8d3` and `00ae102`, both on `main`. The `homepage-pills-cog`
branch was merged by fast-forward and then deleted locally and on GitHub.

**Work.** HerNext Network is gone: its card, case study
(`/work/hernext-network/`), sitemap entry and `llms.txt` / `sprite.md` mentions
were removed. Sprite takes the fourth card, linking to `/sprite/` with
`assets/images/projects/sprite-cover.webp`. Old HerNext links now 404; add a
redirect stub if one turns up in the wild.

**Homepage.**
- "Your business is better than it looks online." is now a pile of tilted pills
  and round badges above a hairline and the copy. "We help close that gap."
  follows the paragraph, and the camera image is gone.
- "Everything you need to show up properly." has a lime highlighter on the last
  three words, here and on `/services/`.
- The closing "Tell us what you're building" panel has a slowly turning
  cogwheel behind it, with its axle 50px past the right edge. The design-table
  illustration sits on the panel's bottom edge.
- The footer tagline is removed on every page, and the theme toggle shows sun and
  moon icons.
- Mobile menu links are larger.
- How each piece works is in README, under Design system.

**Theme and chrome.** Dark is now the default everywhere: studio pages, Journal and
tools. Only a saved `beben-theme = light` switches to light. The navbar is
translucent and blurred. The blur is on `::before`, which keeps the fixed
mobile menu full height.

**Contact.** The hero draws an Archimedean spiral from the top-left corner and
keeps turning it slowly. It is static when the visitor asks for reduced motion.

**Clean-up.** A repo-wide reference check, now `scripts/find_unused_assets.py`,
found 41 tracked files under `docs/` that nothing loads. They were deleted, and
`docs/` dropped from 28 MB to 8.6 MB. All of them are still in git history:
- Sprite 1.0's seasonal banners (`images/banners/`, 8 files). They were
  orphaned when Sprite 2.0 dropped the seasonal banner.
- The old homepage tooling pills (`images/tooling/`, 6 files).
- Pre-2027 photos and covers: `blurnoise.png`, `space cover.png`,
  `game cover.png`, `sprite cover.png`, `porch.jpg`, `outside.jpg`,
  `crystal.jpg`, `tree.jpg`, `hero.jpg`, `colin stars.jpg`, `coverr.jpg`,
  `door to space.jpg`, `fristaid.jpg`, `repkit.jpg`, `watch.jpg`,
  `beben_favi.jpg` and `moto21`–`moto25.jpg`.
- Unused images and icons: `projects/codex-cover.webp`, `sprite-neutral.svg`,
  `icons/pixel-abacus.png`, `icons/pixel-camera.png`,
  `icons/pixel-wet-area-a-frame.png` and `icons/favicon-96x96.png`.

`docs/BingSiteAuth.xml` is unreferenced but kept, because Bing verification fetches it.
The Sprite playground's includes were bumped from 8.4 to 9.4 to match the rest
of the site. `legal-review.md` pointed at an old draft path; it now names
`legal-draft/`. After the clean-up there are 1,980 internal links with 0
broken, and the facts and voice checks are clean.

**Kept on purpose, though nothing links to them:**
- `/new-home/` and `/shop/`: noindex archives.
- `/legal/`, `/business-intelligence/`, `/trek-watch/`, `/tools/` and `/blog/`:
  redirect stubs for old URLs.
- `/dev/sprite/`: the Sprite playground.
- `/redoubt/` and `/kemmy-spa-concierge-preview/`: client previews.

The untracked crossword grid-search scripts in `scripts/` (scratch work from
23 Oct for the Five Letter game) were deleted. The site-copy PDF and the
positioning manuscript moved out of `docs/` into a git-ignored `briefs/`
folder, so they cannot be published by accident.

### Contact: staggered spiral and three-step enquiry (11 Dec 2026, `site.css` 9.6, `contact.js` 9.4)

**The spiral draws ring by ring.** The single hero path was split into one
path per turn (four Béziers each); the 39 that reach the hero are kept,
each tagged `--i`. Each ring draws in 1.3s with a 65ms stagger from the
top-left corner outwards. When the last ring lands, `contact.js` adds
`.is-turning`, which drops the draw animations and starts the 90s turn on
the `<svg>` element itself. The SVG is centred on the hero's corner
(`translate: -50% -50%`, viewBox `-1650 -1650 3300 3300`) and scaled by
`--spiral-unit: max(100vw / 1400, 0.9px)` to match the old 1400x800 slice.
Do not move the rotation back onto an SVG `<g>`, or leave finished
`forwards` draw animations attached: either one repaints every ring on
every frame (measured 100-500ms frames in headless Chrome, versus a steady
16.7ms now). With reduced motion the rings show at once and never turn.

**The enquiry is three questions plus a review.** Name; email *or* phone in
one field (the hint underneath confirms which one it found); then optional
chips plus a short description (either one is enough). The review screen
has an Edit link per row, and after an edit the button reads "Back to
review". Budget, timeline, location, website, business and the package
select are gone. Formspree receives `name`, `email` or `phone`,
`services[]`, `message`, and `package`/`interest` only when a link set
them. `_subject` now names the sender, e.g. "New enquiry from Amina via
bebendesign.com".

**Hidden context survives as a tag.** `?package=foundation|studio|signature|support`
and `?service=business-intelligence` show a removable "Interested in: …"
tag on step 3. The BI parameter also changes the subject line.

**Without JS (or fetch)** all four fieldsets stack as one short native form
with browser validation. Tested in headless Chrome at desktop and 390px
widths, both query parameters, with Formspree stubbed and no console errors.
