---
name: verify
description: Prove a change to this site works by running it locally and using it in a real browser, before committing.
---

# Verify a change

Result: you used the changed part as a visitor, tried to break it, ran the right suite, and reported what you saw.
Local only: never crashlog.ai, a deploy, or a write to Sanity or Stripe.

## Start, ready, stop

Run from the checkout. Set up once; the values are written to a file that every later shell reads. No `.env.local` is
needed; these override one. The Sanity values are public and give token-free published reads.

```bash
OUT=$(mktemp -d); PORT=$(node -e 's=require("net").createServer().listen(0,()=>{console.log(s.address().port);s.close()})')
cat > $OUT/env.sh <<EOF
export NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SANITY_PROJECT_ID=msr24cg4 NEXT_PUBLIC_SANITY_DATASET=production \
  NEXT_PUBLIC_DONATIONS_ENABLED=true STRIPE_SECRET_KEY= SANITY_API_TOKEN= SANITY_REVALIDATE_SECRET= OUT=$OUT PORT=$PORT
EOF
echo "$OUT/env.sh"   # source this path first in every new shell
```

```bash
. "$OUT/env.sh"   # the path printed above
npm ci --no-audit && npm run build && { npm run start -- -p $PORT > $OUT/server.log 2>&1 & }
```

- Ready: `curl -fsS localhost:$PORT/en` succeeds and the page shows real files, not "No issues published yet".
- Donation guard, before any browser use:
  `curl -s -X POST localhost:$PORT/api/donate -H 'content-type: application/json' -d '{"amount":1}'`
  must answer "Donation service is not configured". If not, do not touch a donate button; say so.
- Stop (before any rebuild: a running server serves the old build):
  `: "${PORT:?source env.sh first}"; lsof -ti tcp:$PORT -sTCP:LISTEN | xargs kill; sleep 2; curl -s -o /dev/null localhost:$PORT/en && echo "STILL RUNNING" || echo stopped`

## Outward paths

- Donate (most pages and `/support`): the empty Stripe key keeps it off; expect the on-page error.
- Subscribe and social links leave the site: check the `href`, do not follow it.
- `/studio` edits live Sanity: do not open it. For Studio or schema changes, say the Studio went unexercised and rely
  on the schema tests.
- Run nothing in `scripts/` except `verify.sh`. The Sanity scripts (both backfills, `write-about-copy`,
  `remove-about-intro-line`, `upload-avatars`) can write to live Sanity and read the token from `.env.local` even when
  the variable is empty; `upload-avatars.mjs` has no dry run. The rest only regenerate brand assets today; read a new
  script before you trust it. Test through unit tests where they exist; otherwise say the script went unrun.

## Use it

Drive Chromium from a script in `$OUT`: `NODE_PATH="$PWD/node_modules" node $OUT/x.cjs`, with
`require("@playwright/test")`. In every context, block the rest of the internet:

```js
await context.route("**/*", (r) => {
  const u = new URL(r.request().url());
  const ok = u.hostname === "localhost" || (u.hostname === "cdn.sanity.io" && r.request().method() === "GET");
  return ok ? r.continue() : r.abort();
});
```

- Reach the changed part as a visitor would, from `/en`. Playwright's `click` and `scrollIntoView` can reach what a
  visitor cannot: at phone width, swipe (a touch scroll gesture) and tap.
- Use 390px and 1280px widths, in `/en` and `/es`. Screenshot each into `$OUT`, look at them, check the console.
- Try to break it: at least three attempts chosen for this change (inputs, missing content, longer Spanish, widths
  between breakpoints, keyboard, reduced motion, direct load versus in-site navigation).

## Suites (commands and layout: `CLAUDE.md`)

- Always: `npm run lint`, `npx prettier --check <files you changed>`, `npm test -- --maxWorkers=4` (half, on a shared
  Mac).
- Small change: add the matching specs, `E2E_PROD=1 E2E_PORT=$PORT npx playwright test e2e/<spec> --workers=1`, with
  your server stopped (it starts its own). CSS or layout: include `site-overflow` and `site-contrast`.
- Shared chrome, routing, data fetching or dependencies: all specs. Fonts, images, first paint: also
  `E2E_PORT=$PORT npm run test:perf`.

## Report

What you ran and saw, with screenshot paths, and each break attempt's result. A step that could not run is "not run"
with the reason, never a pass.
