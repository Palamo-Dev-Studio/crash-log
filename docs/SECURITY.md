# Security

## Worth protecting

- Published content and drafts in Sanity, and the accounts that can write them.
- The Stripe account behind donations.
- Server secrets: `STRIPE_SECRET_KEY`, `SANITY_REVALIDATE_SECRET`, and the `SANITY_API_TOKEN` the ship scripts read.
- Readers' safety when they follow links, and the site's reputation.

## Who might attack

- Anonymous visitors and bots calling the two API routes.
- Anyone who can put a hostile link or string into content, including text drafted by AI from outside sources.
- A pull request that tries to reach CI secrets.

## What is trusted

- Sanity's own login and roles for `/studio` and all writes.
- Stripe Checkout for card data: the site only creates a session (`app/api/donate/route.js`).
- Hosting on Vercel. Content from Sanity is trusted for wording, not for link schemes or markup.

## Guards that exist

- Revalidation requires a valid HMAC signature (`app/api/revalidate/route.js`).
- Donations: whole-cent amount within limits, allowed frequencies only, a restricted return path, and a generic error
  to the client (`app/api/donate/route.js`).
- Outbound links from content pass one scheme allow-list (`lib/safeHref.js`).
- JSON-LD is escaped so content cannot close the script tag (`components/JsonLd.js`).
- The public site reads Sanity without a token (`lib/sanity.js`). Env files are ignored (`.gitignore`).
- The backfill, About-copy and intro-line scripts default to a dry run and need `--apply` to write;
  `scripts/upload-avatars.mjs` has no dry run and writes when run (`scripts/`).
- The review workflow runs on `pull_request`, with actions pinned by commit (`.github/workflows/claude-review.yml`).
- `/studio` is kept out of search (`app/robots.js`, `app/(studio)/layout.js`).

Known gaps are not listed in this public file; ask Hector.
