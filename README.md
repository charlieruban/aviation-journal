# Aviation Journal

Aviation Journal is a static Astro and TypeScript website for world aviation news in clear UK English. It is designed mobile first for GitHub Pages, with no database or server for the public website.

The site is linked to the Aviation Journal Facebook Page once the owner adds the real Facebook URL in `site.config.json`. No Facebook URL, contact email, analytics ID, traffic, users or followers have been invented.

## Quick start

Requirements: Node.js 22.12 or newer and npm.

```bash
npm install
npm run dev
```

Open the local address shown in the terminal, usually `http://localhost:4321/`.

## Commands

```bash
npm run validate   # Validate articles and source configuration
npm test           # Run ingestion and safety tests
npm run check      # Run Astro and TypeScript checks
npm run build      # Validate content, then build the static site into dist/
npm run preview    # Preview the production build locally
npm run ingest:dry-run
npm run ingest
```

`npm run build` fails if content validation fails.

## Configuration

Edit `site.config.json` before launch:

```json
{
  "siteUrl": "https://airwaysrecord.com",
  "basePath": "/",
  "facebookUrl": "https://www.facebook.com/your-real-page",
  "contactEmail": "you@example.com",
  "gaMeasurementId": ""
}
```

Rules:

- `siteUrl` is the single source for canonical URLs, Open Graph URLs, RSS, robots and the sitemap.
- Production domain is https://airwaysrecord.com (`public/CNAME`). Deploy workflow pins `SITE_URL=https://airwaysrecord.com` and `BASE_PATH=/`. GitHub repository Settings → Pages → Custom domain must be `airwaysrecord.com`, with Enforce HTTPS enabled after the certificate is issued.
- `facebookUrl` must be the real Aviation Journal Facebook Page URL. Leave it blank until known.
- `contactEmail` must be a real monitored email address. Leave it blank until known.
- `gaMeasurementId` must be a real Google Analytics 4 ID such as `G-XXXXXXXXXX`, or blank. Blank means no analytics script loads. A real ID loads GA4 exactly once in the base layout.
- Never put API keys or secrets in `site.config.json`, frontend code or the repository.

## Routes

The static build creates clean trailing slash URLs:

- `/`
- `/airlines/`
- `/airports/`
- `/aircraft/`
- `/routes/`
- `/countries/`
- `/countries/[country]/` for every configured country
- `/article/[slug]/`
- `/tags/[tag]/`
- `/search/`
- `/saved/`
- `/about/`
- `/contact/`
- `/privacy/`
- `/terms/`
- `/corrections/`
- `/sources/`
- Custom `404.html`
- `/rss.xml`
- `/sitemap.xml`
- `/robots.txt`
- `/search-index.json`

There is no Safety category, section or page. A major safety related story may be placed under Latest through Airlines, Airports or Aircraft when editorially appropriate.

## Countries and tags

Country data lives in `src/data/countries.json`.

Popular countries are shown first: United States, United Kingdom, Australia, New Zealand, Canada and Ireland. The full A to Z list includes every configured country, including India only in the complete list. There is no featured India category.

Every country has a page such as `/countries/united-states/`. Empty countries show “No stories yet.”, are `noindex`, and are excluded from the sitemap.

Every article has 4 or 5 tags. Category tags open category pages. Country tags open country pages. Other tags, such as an airline, airport or aircraft type, open `/tags/[tag]/` listing pages.

## Adding a real article

1. Copy `templates/article-template.md` into `src/content/articles/`.
2. Rename the file so the filename exactly matches the `slug` field, for example `src/content/articles/delta-opens-new-route.md`.
3. Write an original title and one sentence standfirst.
4. Write a concise 60 to 160 word summary introduction in clear UK English.
5. Write the long-form body below the frontmatter: 500 to 800 words as
   flowing SHORT paragraphs with clear gaps between them and images in
   between: at most 3 sentences per paragraph, ideally 2 (Ventus,
   2027-01-01, after the Mexico City charges article read as a wall of
   text). Never write a long paragraph; break it up so readers can breathe.
   The renderer splits any longer paragraph automatically and the
   validator rejects paragraphs over 3 sentences in articles published
   from 2 January 2027.
   No section headings in 500 to 800 word articles; headings are only for
   truly long pieces over 800 words, reports and reviews. Cover what
   happened, background and context, what it means for passengers and what
   happens next inside the paragraphs. No filler, repetition or padding.
   Add 3 or 4 key facts and a why it matters box that does not repeat the body.
6. Set `category` to one of the configured categories.
7. Set `countries` using exact names from `src/data/countries.json`.
8. Add 4 or 5 tags, including the category and at least one country.
9. Add the real `sourceName`, HTTPS `sourceUrl` and `sourcePublishedAt`.
10. Set `author` to `Airways Record` unless a named author is supplied.
11. Keep `status: "draft"` during review. Draft articles are not built as public pages.
12. Change to `status: "published"` only after human approval.
13. Run `npm run validate`, `npm test` and `npm run build`.

Editorial rules:

- Standard news articles published from 31 December 2026 are long-form
  (500 to 800 word body, flowing short paragraphs of at most 3 sentences,
  ideally 2, with clear gaps, no section headings; headings
  only over 800 words, reports and reviews). Earlier articles keep
  their original summary format and are exempt. Reviews, reports and Premium
  supplied pieces are exempt from the body length rule. The validator
  enforces this; see `src/lib/editorial.mjs`.

- Report facts in your own words. Do not copy sentences, headlines, structure or long passages.
- Do not scrape or bypass paywalls, logins, robots restrictions or terms.
- Do not use source images unless the licence clearly allows reuse.
- Images require `src`, `alt`, `credit` and `licence`.
- Do not invent dates, numbers, aircraft types, routes, quotes or causes.
- Flag uncertain facts for human review.
- Use “aircraft” or “plane”, never “jet” as a noun.
- Never show a bare flight number. Always include the airline name.
- Do not use em dashes in article copy.
- No hype or clickbait.
- Nothing from an external source publishes automatically.

## Removing sample stories before launch

Sample articles are clearly labelled “Sample story”, use fictional organisations, are `noindex`, and are excluded from the sitemap, RSS, production search index and NewsArticle structured data.

Before launch:

```bash
rm src/content/articles/sample-*.md
npm run validate
npm test
npm run build
```

Then search the `dist/` folder for `Sample story` and confirm there are no sample article pages left. Add real published articles before expecting category, country, tag, RSS or sitemap entries to appear.

## Search, saved stories and sharing

- Search uses `/search-index.json`, generated from real published articles in production. In local development only, sample stories are included so search can be tested.
- Saved stories use browser local storage on the reader device. No account is needed.
- Share buttons use the device share sheet when available and copy the link as a fallback.
- Related stories are selected by category, country and tag overlap.
- Listing pages show a load more button after 12 stories when JavaScript is available.

## News sources

Source configuration lives in `src/data/sources.json`. Only these seven sources are configured:

1. Simple Flying
2. AeroRoutes
3. Aerospace Global News
4. AeroTime
5. Paddle Your Own Kanoo
6. Aviation A2Z
7. TheTravel

Every source starts disabled. Global ingestion also starts disabled.

RSS is for discovery and draft preparation only. It is not permission to republish full text or images.

Unverified feeds are stored with `rssUrl: null` so ingestion cannot use them. In particular:

- Aerospace Global News: discover RSS from the site itself. Do not guess or scrape.
- AeroTime: verify feed, robots rules and terms before enabling.
- Aviation A2Z: verify the correct current feed from the site itself.
- TheTravel: the reported main feed is recorded separately, but a travel news only feed is not verified, so `rssUrl` remains null.

### Enabling a source

Only enable a source after human approval:

1. Verify the exact RSS URL from the source website.
2. Check robots rules, terms and any reuse limits.
3. Set `rssUrl` to the verified feed URL.
4. Review `includeKeywords`, `excludeKeywords`, categories and `maxItemsPerRun`.
5. Set that source `enabled` to `true`.
6. Set top level `ingestion.enabled` to `true`.
7. Run `npm run ingest:dry-run` first.
8. Review the output before writing drafts.

To disable a source, set its `enabled` value to `false`. To stop all ingestion, set `ingestion.enabled` to `false`. Disabled sources make no network requests.

Do not add substitute sources without updating the editorial approval, validation list, tests and this README.

## Ingestion draft flow

Run manually:

```bash
npm run ingest:dry-run
npm run ingest
```

Ingestion:

- Fetches only RSS metadata and feed excerpts from enabled verified feeds.
- Uses excerpts in memory only for filtering and suggestions.
- Stores only source title, source URL, publication time, suggested category, suggested countries, suggested tags and short internal notes.
- Never stores or commits full copyrighted article text.
- Normalises URLs and removes tracking parameters.
- Deduplicates by source URL and title similarity.
- Merges the same story from several sources into one draft lead with all source links.
- Applies per source caps and a total draft cap.
- Ranks United States, United Kingdom, Australia, New Zealand, Canada and Ireland stories higher without excluding major world stories.
- Writes draft leads to `drafts/`, never to `src/content/articles/`.
- Never publishes automatically.

The GitHub Actions workflow `.github/workflows/ingest.yml` is manually triggered only. Its cron schedule is commented out until the owner approves sources, frequency, AI provider and costs.

When run without dry run, the workflow opens a pull request containing draft leads. Merging a reviewed pull request is publishing approval only for finished approved article files. Draft leads alone do not publish anything.

### AI keys and cost limits

No AI provider is enabled in this codebase. If AI drafting is added later:

- Store keys only in GitHub Secrets.
- Suggested secret names: `AI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`.
- Never paste secret values into chat, code, issues or pull requests.
- Set a provider spending limit before enabling any schedule.
- Keep per run draft caps low until quality and cost are proven.
- Keep human review before publication.

## GitHub upload steps

1. Create a new GitHub repository, for example `aviation-journal`.
2. Do not add a README, licence or `.gitignore` on GitHub if you are uploading this complete project, to avoid merge conflicts.
3. Unzip the project on your computer.
4. Open a terminal in the unzipped `aviation-journal` folder.
5. Run:

```bash
git init
git add .
git commit -m "Initial Aviation Journal website"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/aviation-journal.git
git push -u origin main
```

Replace `YOUR-USERNAME` and the repository name with your real GitHub details.

## GitHub Pages deployment steps

1. Open the repository on GitHub.
2. Go to **Settings**.
3. Open **Pages** in the left sidebar.
4. Under **Build and deployment**, set **Source** to **GitHub Actions**.
5. Push to `main`, or open **Actions**, choose **Build and deploy to GitHub Pages**, and run it manually.
6. Wait for the build and deploy jobs to finish.
7. Open the Pages URL shown in the deployment job or in **Settings → Pages**.
8. If using a custom domain, add it in **Settings → Pages**, configure DNS with your domain provider, wait for DNS checks, then enable **Enforce HTTPS** when available.
9. Update `site.config.json` with the final `siteUrl`, real Facebook URL, real contact email and GA4 ID if used.
10. Push the configuration change and confirm the new deployment succeeds.

The deploy workflow runs tests, validates content, builds the static site and deploys `dist/` to GitHub Pages. It fails if tests, validation or the build fail.

## SEO and trust files

Included:

- Unique page titles and meta descriptions
- Canonical URLs from `site.config.json`, with GitHub Pages workflow overrides
- Open Graph and Twitter cards
- Sitemap with real published articles and non-empty listing pages only
- Empty country pages excluded from the sitemap and marked `noindex`
- `robots.txt` pointing to the sitemap
- RSS with real published articles only
- NewsArticle structured data only for real published articles
- Breadcrumb structured data where appropriate
- Draft About, Contact, Privacy, Terms, Corrections and Sources and Copyright pages

Legal and policy pages are drafts for owner review, not legal advice.

## Accessibility and performance

- Mobile first design for 360px and 390px phones
- Minimal glassmorphism with light blur and solid fallback
- System fonts, no heavy animation libraries
- Minimum 44px tap targets for main controls
- Horizontally swipeable category chip bar
- Light mode by default, system preference respected, dark mode toggle included
- Keyboard navigation, visible focus, semantic HTML and screen reader labels
- `prefers-reduced-motion` support
- Lazy loading is used where appropriate for article images below the main content pattern
- Web app manifest included so the site can become a PWA later, without adding a service worker yet

## Launch checklist

- [ ] Add real `siteUrl` in `site.config.json`.
- [ ] Add real Facebook Page URL.
- [ ] Add real monitored contact email.
- [ ] Decide whether to add a real GA4 measurement ID.
- [ ] Review About, Contact, Privacy, Terms, Corrections and Sources pages.
- [ ] Remove all sample articles.
- [ ] Add checked real published articles.
- [ ] Confirm every article has source name, source URL, key facts, why it matters and 4 or 5 tags.
- [ ] Confirm every image has alt text, credit and licence.
- [ ] Run `npm run validate`.
- [ ] Run `npm test`.
- [ ] Run `npm run check`.
- [ ] Run `npm run build`.
- [ ] Preview the production build on a phone size viewport.
- [ ] Check Latest, Airlines, Airports, Aircraft, Routes and Countries.
- [ ] Check popular countries, country search and empty country pages.
- [ ] Check article pages, tag links, related stories, share and saved stories.
- [ ] Check search with a real published story.
- [ ] Check `/rss.xml`, `/sitemap.xml` and `/robots.txt`.
- [ ] Upload to GitHub and set Pages source to GitHub Actions.
- [ ] Confirm the GitHub Pages deployment succeeds.
- [ ] Keep ingestion disabled until sources, frequency, AI provider and costs are approved.

## Project structure

```text
.
├── .github/workflows/
│   ├── deploy.yml
│   └── ingest.yml
├── drafts/
├── public/
├── scripts/
│   ├── ingest/
│   └── validate-content.mjs
├── src/
│   ├── components/
│   ├── content/articles/
│   ├── data/
│   ├── layouts/
│   ├── lib/
│   ├── pages/
│   ├── scripts/
│   └── styles/
├── templates/
├── tests/
├── astro.config.mjs
├── package.json
└── site.config.json
```

## Monetisation Phase 1 (static-safe foundation)

Airways Record is a static Astro site on GitHub Pages with no backend, database,
accounts or payments. Phase 1 therefore ships the monetisation surfaces that are
safe on a static site, all switched off until real accounts exist. Readers see
no placeholder or fake advertisements.

### Advertise With Us page

`/advertise/` explains display advertising, sponsored content, future
newsletter sponsorship and jobs, placements and formats. Enquiries use a
prefilled email to the configured contact address because there is no form
backend yet. No audience statistics are published until verified analytics
exist; the media kit and rate card are "available on request".

### Enabling Google AdSense

The AdSense verification script (publisher `ca-pub-2413885523866828`) is
installed in the head of every page via `BaseLayout.astro`, the publisher ID
is set in `src/data/ads.json`, and `public/ads.txt` declares the account.
Manual placements remain disabled until approval and ad unit slot IDs exist.

1. Get AdSense approval for airwaysrecord.com and create ad units in AdSense.
2. Confirm `adsenseClientId` in `src/data/ads.json` still matches the
   approved publisher ID (`ca-pub-...`).
3. For each placement you want live (`homepage-top`,
   `homepage-between-sections`, `article-below-headline`, `article-mid`,
   `article-end`, `category-top`, `footer`, `mobile-sticky`), set
   `enabled: true`, `provider: "adsense"` and `adsenseSlot` to that unit's
   slot ID.
4. Rebuild and deploy. A placement renders nothing while disabled or without
   a slot ID. When live it is labelled "Advertisement" and loads only after
   the reader accepts cookies in the consent banner.

Direct-sold creatives: set `provider: "custom"`, `href` to the advertiser
landing page, `alt` text, and `creatives` with `desktop`, `tablet` and
`mobile` image entries (`src`, `width`, `height`) in `src/data/ads.json`.
Direct advertisements are served by Airways Record with no tracking cookies,
are labelled "Advertisement", link with `rel="sponsored nofollow noopener"`,
and show without cookie consent. All placements are currently disabled.
Legacy trusted markup can still go in `html`; treat it like code.

### Sponsored articles

Add to an article's frontmatter:

```yaml
sponsored: true
sponsorName: "Example Airlines"
sponsorLogo: "https://example.com/logo.png" # optional
```

The article page, story cards, homepage trending/popular cards and search
results then show a visible "Sponsored Content" label, and the article carries
a paid-partnership banner. Validation requires `sponsorName` when
`sponsored: true`.

### Affiliate products

Add to an article's frontmatter:

```yaml
affiliateProducts:
  - name: "Product name"
    description: "Short honest description."
    url: "https://retailer.example/product"
    image: "https://example.com/product.jpg" # optional
    price: "£49" # optional
```

A "Recommended" box renders only when products are present, with automatic
affiliate disclosure and `rel="sponsored nofollow noopener"` links.

### Analytics and consent

Google Analytics 4 is installed directly via gtag.js: `gaMeasurementId` in
`site.config.json` is `G-SGE9EWGG1J`. The consent banner appears because
analytics is configured; GA4 (`gtag/js?id=G-SGE9EWGG1J` plus `gtag('config',
...)`) loads only after the reader accepts, and not at all if they reject.
The choice is stored in local storage. A Google Tag Manager container
(`GTM-NS6BNK64`) was also supplied but is deliberately not installed, to
avoid double counting; install GTM instead of, never as well as, the direct
GA4 tag if tag management is wanted later.

### Revenue data and Phase 2 backend

`src/data/revenue.json` is an empty, backend-ready transaction ledger
(`currency` plus a `transactions` array). It is not imported by any page and
contains no figures. A secure revenue dashboard, memberships, Stripe payments,
jobs board, advertiser portal, newsletter system and report/photo marketplaces
all require a backend with authentication and a database (Phase 2 onwards) and
must not be faked on the static site. Record only real transactions from
verified payment/advertising/affiliate reports once that backend exists.

## Premium membership (front-end foundation)

`/premium/` presents Free and Premium ($1.99/month or $19.99/year)
(£299/year) tiers. Prices, benefits and checkout links live in
`src/data/premium.json` and are editable there.

### Connecting Stripe

1. Create products/prices and Payment Links in the Stripe dashboard.
2. Paste the public Payment Link URLs into `stripePaymentLinks` in
   `src/data/premium.json` (`premiumMonthly`, `premiumYearly`,
   `corporateYearly`). While a link is empty, that tier's button is a
   prefilled email enquiry instead of a checkout. There is no fake checkout
   and no card collection on the site.
3. Never put Stripe secret keys (`sk_...`) in this repository. Payment Links
   are public URLs; secret keys belong only in a backend.

### Premium articles

Add `access: premium` (or `corporate`, `registered`, `free`) to article
frontmatter. Premium/corporate articles show a Premium pill on cards,
homepage, search and the article page. The article page renders only the
headline, standfirst and an unlock box; the summary, key facts and
why-it-matters text are not rendered into the HTML, and RSS/search carry
title and standfirst only.

Security limitation, plainly: this is a static site, so this paywall is a
front-end teaser, not secure access control. Article text still exists in
this public repository. Real member accounts, entitlement checks and secure
premium content require the Phase 2 backend with authentication, a database
and Stripe webhooks. Do not publish genuinely sensitive premium content
until that backend exists.

## Newsletter (Kit)

The Airways Record briefing signup appears on the homepage (after Popular
this week), at the end of articles, and on `/newsletter/`. Config lives in
`src/data/newsletter.json`: `enabled`, `provider` (`kit`), `providerName`
(`Kit`) and `landingPageUrl`.

Subscribe free opens the Airways Record Kit landing page in a new tab,
where readers finish signup. Kit handles confirmation emails, the weekly
send and unsubscribes. No emails are stored by the website.

To change the landing page, update `landingPageUrl` in
`src/data/newsletter.json`, then rebuild and deploy. Never put provider API
keys in this repository; landing page URLs are public, API keys belong
only in a backend.

## Accounts, comments and admin (Firebase)

Reader accounts and article comments run on Google Firebase (project
`airways-record`): Firebase Authentication (email/password and Google) and
Cloud Firestore. The public web config lives in `src/lib/firebase-config.ts`;
it identifies the project and is not a secret. Firebase Analytics is
deliberately not loaded, because Google Analytics 4 (`G-SGE9EWGG1J`) is
already installed with consent and loading both would double-count readers.
Firebase code loads lazily, only on article, account and admin pages.

- Comments appear on every article, above the newsletter/Premium box and
  Related articles. Readers must sign in to post. Comments are text only
  (rendered with `textContent`, never HTML), limited to 1,000 characters,
  links are blocked, and posting is rate-limited in the browser. Readers can
  delete their own comments; the admin can delete any comment.
- `/account/` is the sign-in/sign-up page, linked from the person icon in the
  header (Premium text on desktop, crown on mobile, then the person icon;
  there is no hamburger menu, former menu links live in the footer).
- `/admin/` is the admin dashboard, restricted to the admin email
  `airlinejournal@gmail.com` in both the UI and the security rules. It offers
  comment moderation, article overrides and private article drafts.

### One-time Firebase console setup (owner)

1. Authentication > Sign-in method: enable Email/Password and Google.
2. Authentication > Settings > Authorized domains: add `airwaysrecord.com`
   and `www.airwaysrecord.com` (needed for Google sign-in).
3. Firestore Database > Rules: paste the contents of `firestore.rules`
   from this repository and Publish.
4. Storage: enable it if prompted, then Storage > Rules: paste
   `storage.rules` and Publish. Storage is only used for admin image uploads.
5. Create the admin account by signing up on `/account/` (or Google sign-in)
   with `airlinejournal@gmail.com`.

Until the Firestore rules are published, production-mode Firestore denies
reads and writes, so comments will show as unavailable. Publishing the rules
is what switches comments on.

### Admin article overrides: what they can and cannot do

Articles are markdown files in this GitHub repository, built into static
pages. Firebase cannot edit those files without a GitHub token or a backend
service, and putting a GitHub token in the browser would let anyone who
extracts it rewrite the whole site, so that is deliberately not done.

Instead, the admin dashboard stores overrides in Firestore
(`articleOverrides/{slug}`): headline, standfirst, image URL or uploaded
image, replacement body text, or hiding the article. Overrides apply on the
article page in the reader's browser straight away. Limits: search engines
index the static GitHub version, overrides do not change the homepage cards,
category pages, RSS or sitemap, and a hidden article's URL still exists for
search engines until the file is removed. New article drafts saved in the
dashboard are private in Firebase and are not published until added as
article files. For permanent edits and publishing, update the markdown in
this repository (Muse does this), or later add a small backend/GitHub
integration that commits changes securely.

## Image and caption standard

Site-wide for every current and future article (hero, inline, review and
Premium report): captions are small and subtle, 0.78rem grey, normal style,
4px below the image, using `article-caption` styling. A markdown image
followed by an italic-only paragraph is merged by the article parser into a
figure with that caption. Every image inside an article (hero, inline,
review and Premium report) displays at a 3:2 ratio (Ventus, 2027-01-01),
cropped with `object-fit: cover` around the subject, even when the supplied
photo is vertical; this supersedes the earlier natural-aspect rule. Portrait
3:4 is used only when Ventus explicitly asks for it for that image or
article: set frontmatter `image.ratio: "3:4"` for the hero, or use
`<figure class="image-portrait">` for an inline image. Keep the subject in
frame with frontmatter `image.focus: "center 30%"` (hero) or
`data-focus="center 30%"` on the inline figure; the default focus is centre.
Never stretch an image to fit the ratio. Alignment rule (Ventus, 2027-01-01,
after Japan Airlines A350-1000 and Emirates 777-300ER noses were cut off):
this is enforced, not left to memory. Any image wider than its frame
(article 3:2, cards 16:9) is contain/full-frame by default in the
templates (`imageFit` in `src/lib/images.mjs`, dimensions in
`src/data/image-dimensions.json`), even if `fit: "cover"` was written, and
a browser auto-fit safety net catches images with unknown dimensions.
The validator fails an explicit cover on a wide image and, for articles
published from 2027-01-01 20:00 GMT, requires natural dimensions
(frontmatter `image.width`/`image.height`, inline
`data-width`/`data-height`) or `fit: "contain"` when dimensions are not
already known. Authors must still check the rendered 3:2 crop before
publishing, not just the original photo: nose, tail and wingtips fully
framed, every hero and inline image, no exceptions. Use focus/crop only
when the subject remains fully framed; when in doubt for a full side-on
aircraft, contain.

Hero, inline, card and homepage images use responsive `srcset` derived at
render time in `src/lib/images.mjs`. Stored Wikimedia URLs stay at the
verified 500px size; templates offer only Wikimedia's allowed thumbnail
widths 500, 960 and 1280 (640, 800 and 1024 return HTTP 400). Article
heroes and inline images offer all three with a 960px fallback, ordinary
cards offer 500/960 so listings stay efficient, and the homepage lead and
featured cards offer all three. Local supplied photos and press images pass
through unchanged. Do not use Planespotters or JetPhotos photographs
without written permission: photographer credit alone is not permission.
Ventus confirmed written permission covers the previously excluded images
in his library (730 images in public/images/library, index.json). When
using any Planespotters.net picture from the library, credit the named
photographer exactly as in the index: credit "Photo: [Photographer] via
Planespotters.net", licence "Written permission via Ventus /
[Photographer]". Never use generic "Photo: Airways Record" for a
Planespotters picture. For other library images use the entry's own
credit/licence from index.json exactly.
