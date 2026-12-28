# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

The Crash Log is a bilingual (EN/ES) newsletter website about AI and tech failures. An AI newsroom team produces the content; a human editor (Hector Luis Alamo) curates and publishes it. Built with Next.js 16 (App Router) and Sanity 5 as the headless CMS.

## Commands

- `npm run dev` — Start development server (Next.js + embedded Sanity Studio at `/studio`)
- `npm run build` — Production build
- `npm run start` — Start production server

- `npm test` — Run Vitest unit/component/integration tests
- `npm run test:watch` — Run Vitest in watch mode
- `npm run test:coverage` — Run tests with coverage report
- `npm run test:e2e` — Run Playwright e2e tests (auto-starts the dev server; `E2E_PROD=1` builds and runs a production server instead, which is what full runs should use; `E2E_PORT` picks the port)

- `scripts/verify.sh` — Build-gate verification (runs lint, format check, tests, then build; exits non-zero on failure)

## Architecture

**Stack:** Next.js 16.4.6 (React 19, App Router) · Sanity 5.13.0 · Plain CSS (design tokens + CSS modules)

**Routing:** App Router with route groups. Site pages live in `app/(site)/[locale]/`. Sanity Studio lives in `app/(studio)/studio/[[...index]]/`. Each group has its own root layout with `<html>` tag — enabling dynamic `lang` attribute per locale. Root `/` redirects to `/en` via middleware.

**Locale detection** (`middleware.js`): Cookie (`CRASH_LOG_LOCALE`) → Accept-Language header → defaults to `en`. Supported locales: `en`, `es`.

**Locale utilities** (`lib/locale.js`): `t(field, locale)` resolves localized fields with EN fallback. `hasFullTranslation()` checks if an issue has complete Spanish content. Exports `LOCALES`, `DEFAULT_LOCALE`, `LOCALE_LABELS`, `LOCALE_OG`.

**Sanity client** (`lib/sanity.js`): Exports `client` (null-safe — returns `null` when `projectId` is invalid/placeholder; `useCdn: false` so post-webhook fetches always see fresh data instead of a ~60s-stale CDN read), `sanityFetch()` wrapper with Next.js cache revalidation (default 5 min) that tags every request `"sanity"`, and `urlFor()` chainable image URL builder. API version: `2024-03-01`.

**Data fetching** (`lib/queries.js`): GROQ queries with try/catch fetch wrappers using `sanityFetch()`. `getLatestIssue()`, `getIssueBySlug()`, `getAllIssueSlugs()`, `getAllIssuesSummary()`. All return `null`/`[]` on failure.

**Revalidation** (`app/api/revalidate/route.js`): Sanity webhook endpoint. Validates HMAC signature via `next-sanity/webhook`, then calls `revalidateTag('sanity')` — paired with `sanityFetch()` tagging every request `"sanity"` (see `lib/sanity.js` above); neither half works alone. Time-based revalidation (5 min) via `sanityFetch` remains as a safety net.

**Portable Text** (`lib/portableText.js`): Component config for `@portabletext/react` — blocks, marks (with safe external links), and image types.

**Sanity Studio config** (`sanity.config.js`): Registers all schemas, uses `structureTool` + `visionTool` plugins.

**Styling:** "Field Manual" design (cream paper, ink type, stamp roundel). Design tokens in `app/globals.css` (`--cream`, `--card`, `--ink`, `--rule`, `--terra(-ink)`, `--teal(-ink)`, `--muted`, `--label`, `--wrap`, `--gutter`, font aliases). Components use CSS modules. No CSS framework. Spec and mockups: `docs/reference/field-manual/`.

**Series:** come from the document type — `issue` = Off the Rails (OTR-###), `practical` = Practical (FIX-###), `column` = Nico's Notes (NOTE-###). Codes, bylines (`getByline`), the "Reported with Nico" credit (`getCredit`) and series colours live in `lib/series.js`.

**Dates:** every displayed date goes through `lib/formatDate.js` (UTC, never a weekday); an ESLint rule bans date formatting elsewhere (RSS routes may use `toUTCString`).

## Content Model (Sanity Schemas)

Schemas live in `sanity/schemas/`. Object types in `sanity/schemas/objects/`.

**Documents:** `issue` (Off the Rails edition) → references `story` docs and inline `stackTraceHit` objects; optional `byline` (`"newsroom"` sentinel for archive issues #1–27). `story` (one case: headline, `verdict`, `summary`, `image` + credit, sources with optional date, body, legacy `severity`). `practical` (Practical article with custom blocks: steps, exhibit, callout, pullQuote, codeBlock, replyAsk). `column` (Nico's Notes). `category` (coverage beat). `agent` (AI or human masthead member). `aboutPage` and `siteSettings` are singletons.

**Severity levels** (on stories): Free-text string field. Shown as a plain mono label (or the story's `verdict` when set); no per-label or per-position colours.

**Localization strategy:** Field-level bilingual via reusable object types — `localizedString`, `localizedText`, `localizedBlockContent`. English is required; Spanish is optional. See `docs/reference/crash-log-i18n-guide-revised.md` for details.

## Key Conventions

- Path alias: `@/*` maps to project root (configured in `jsconfig.json`)
- All new code files must start with a two-line `ABOUTME:` comment explaining the file's purpose
- Components live in `components/` (flat, not nested by feature yet)
- Rich text uses Sanity Portable Text, rendered with `@portabletext/react`

## Environment Variables

Required in `.env.local`:

- `NEXT_PUBLIC_SANITY_PROJECT_ID` — Sanity project ID
- `NEXT_PUBLIC_SANITY_DATASET` — Sanity dataset name (defaults to `production`)
- `STRIPE_SECRET_KEY` — Stripe secret key for Checkout Sessions (server-only)
- `NEXT_PUBLIC_DONATIONS_ENABLED` — Set to `"true"` to show the DonateCTA component
- `SANITY_REVALIDATE_SECRET` — HMAC secret for Sanity webhook revalidation (server-only)

## Reference Documentation

- Verifying a change before commit: `.claude/skills/verify/SKILL.md`
- What the site is for: `docs/PRODUCT.md`
- Look and design choices: `docs/DESIGN.md`
- What is protected and how: `docs/SECURITY.md`

Detailed design and content specs live in `docs/reference/`:

- `crash-log-content-model-revised.md` — Full schema field definitions
- `crash-log-i18n-guide-revised.md` — Localization strategy and patterns
- `crash-log-design-system.jsx` — Color palette, typography, severity tokens
- `crash-log-site-design.jsx` — UI component specifications
- `crash-log-about-page-draft.md` — About page copy

Execution plans: `docs/plans/active/` (in progress) and `docs/plans/completed/` (done).

## SEO

- Dynamic `generateMetadata` on all pages with locale-aware OG, Twitter cards, and hreflang alternates
- JSON-LD schemas: `WebSite` (site layout), `NewsArticle` + `BreadcrumbList` (issue pages)
- `robots.js` disallows `/studio/`, adds crawl-delay for AI bots
- `sitemap.js` generates entries for all pages × locales with hreflang alternates and `x-default`
- Studio layout has `noindex`/`nofollow` robots meta

## Current State

The "Field Manual" restyle is live (shipped 2026-11-01; plan, decisions and ship runbook: `docs/plans/completed/field-manual-restyle.md`). Archive issues #1–27 carry `byline: "newsroom"` and archive stories carry `verdict`; the About copy in Sanity comes from `docs/plans/active/about-page-sanity.json`. Subscribe buttons are plain links to Substack's subscribe page; Substack handles confirmation and delivery. Stripe donations (prompt on every page except `/support`), on-demand revalidation, RSS feeds and per-route OG/Twitter images are in place. Ship-time Sanity writes use scripts in `scripts/`: the backfill, About-copy and intro-line ones are dry run by default; `upload-avatars.mjs` has no dry run. Deployed to Vercel at `crashlog.ai`.

## Testing

**Vitest** for unit, component, and integration tests. **Playwright** for e2e.

- Config: `vitest.config.mjs` — jsdom environment, `@` path alias, CSS module proxy, custom JSX-in-`.js` plugin
- Config: `playwright.config.mjs` — Chromium; dev server by default, production build with `E2E_PROD=1`; port from `E2E_PORT` (default 3000)
- Setup: `__tests__/setup.js` — jest-dom matchers, DOM cleanup
- Mocks: `__tests__/mocks/` — next/image, next/link, next/navigation stubs
- Unit tests: `__tests__/unit/lib/` (series, formatDate, readingTime, queries, …), `__tests__/unit/` (token/contrast/lint-rule property tests, backfill script guards)
- Component tests: `__tests__/unit/components/`
- Integration tests: `__tests__/integration/` — middleware, robots, rss-feed, donate, revalidate, OG/twitter image coverage and parity
- E2E tests: `e2e/` — page specs per route family, plus site-wide crawls: `site-overflow.spec.js` (every sitemap route at 320/360/390) and `site-contrast.spec.js` (WCAG AA on rendered text and hover states). `perf-budget.spec.js` holds the throttled slow-4G LCP and CLS budgets: run it with `npm run test:perf` (production build, 1 worker; it skips otherwise)

**JSX in .js files:** The project uses JSX in `.js` files (Next.js convention). A custom Vite plugin in `vitest.config.mjs` (`jsxInJsPlugin`) transforms these via esbuild before Vite's import analysis.

## Branches and merging

- Work: branch from `develop`, open the PR into `develop` (`gh pr create --base develop`: the default base is `main`), squash.
- Release: cut `release/YYYY-MM-DD` from `develop`, open the PR into `main`, merge with a merge commit. Hector approves. Merging to `main` puts the site live.
- Urgent fix: branch from `main`, PR into `main` with Hector's approval, then merge `main` back into `develop` with a merge commit.
- These always need Hector, on either branch: `.github/`, `.claude/`, `CLAUDE.md` and `AGENTS.md` files, `scripts/verify.sh`, and at the root: every dotfile, `package.json`, `*.config.*`, `*.setup.*`, `jsconfig.json`, `vercel.json` and `__tests__/setup.js`. `package-lock.json` alone does not.
- A change to `claude-review.yml` goes to `main` first, on a branch cut from `main` (Hector merges it; `main` never requires `review`), then `main` is merged back into `develop` with a merge commit. The action fails when the copy that runs differs from `main`'s, so a PR that edits the file is always red, and merging `main` in cannot fix that. A branch whose copy is only older than `main`'s goes green after merging `main` in.
- A PR that weakens, skips or removes a test, or changes how `verify` runs, stays red on `review`, even when the change is right. Make it on a new branch cut from `main`, never from `develop`, and open it into `main`: Hector decides there, then `main` is merged back into `develop` with a merge commit. If the test exists only on `develop`, open the PR into `develop` and Hector merges it by bypass.
- Merging `main` back into `develop` is a PR too. When it carries one of Hector's paths, or a change that made `review` red, Hector merges that PR as well (by bypass if `review` is red again).
- Two checks: `verify` (lint, unit tests and the build passed) and `review` (`claude[bot]` said GOOD TO MERGE for the head commit).
- The browser tests (`e2e/`) are not in `verify`, because several of them judge the newest published articles. Before opening a release PR, run all of them with `E2E_PROD=1` and the environment described in `.claude/skills/verify/SKILL.md`, and put the result in the PR.
