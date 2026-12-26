# Product

## Who it is for

Readers of a bilingual (EN/ES) publication about AI and tech failures (`README.md`), above all owner-operators and
professionals reading long practical posts (`docs/reference/field-manual/SPEC.md`, Goal).

## What it must do

- Publish three series: Off the Rails (cases with a verdict and source links), Practical (how-to guides) and Nico's
  Notes (a column) (`lib/series.js`, `lib/aboutFallback.js`).
- Serve every page in English and Spanish. English is required; missing Spanish falls back to English
  (`lib/locale.js`). `/` picks a language from the saved choice, then the browser (`middleware.js`).
- Let readers browse, search the archive and browse by beat (`app/(site)/[locale]/`).
- Say who wrote what: bylines and the "Reported with Nico" credit come from `lib/series.js`.
- Show newly published content without a deploy (`app/api/revalidate/route.js`, `lib/sanity.js`).
- Offer RSS feeds, a sitemap and social preview images (`app/(site)/[locale]/feed.xml/`, `app/sitemap.js`,
  `lib/ogTemplate.js`).
- Hand subscriptions to Substack (`lib/substack.js`) and take one-time or monthly donations from $3 to $999 through
  Stripe Checkout (`app/api/donate/route.js`). `NEXT_PUBLIC_DONATIONS_ENABLED` shows the prompt on other pages
  (`components/DonateCTA.js`); `/support` works whenever the Stripe key is set.

## What it must never do

- Show a weekday on a date (`docs/reference/field-manual/SPEC.md`, `lib/formatDate.js`, `eslint.config.mjs`).
- Put ads, sponsors or a paywall on the content: the site promises readers there are none
  (`components/DonateCTA.js`, `components/SupportContent.js`).
- Show a draft or unpublished piece: the list and page queries filter on `status == "published"` (`lib/queries.js`).
- Claim gifts are tax-deductible (`components/DonateCTA.js`).
- Write to live content without Hector's go (`docs/plans/completed/field-manual-restyle.md`, Ship runbook).

## Open questions for Hector

- Is the newsletter still moving from Substack to Ghost(Pro)? `docs/plans/active/newsletter-ghost.md` is not started.
- Is the donation prompt meant to be on in production? The switch is an environment value the repo does not hold.
- The Support page calls the Log "an autonomous AI newsroom" and "hallucination-free"
  (`components/SupportContent.js`); the About copy describes Hector and Nico (`lib/aboutFallback.js`). Are both current?
- `README.md` says "dark theme by default" and a ~1h revalidation fallback; `CLAUDE.md` and `lib/sanity.js` say cream
  paper and 5 minutes. Should the README be corrected?
