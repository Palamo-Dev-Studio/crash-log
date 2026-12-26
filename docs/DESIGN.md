# Design

The look is "Field Manual": a printed incident report on cream paper, ink type, a rubber-stamp roundel and file
codes. It replaced a darker look that read as menacing. Spec and mockups: `docs/reference/field-manual/`.

## Where the values live

- Colour, spacing and font tokens: `app/globals.css` (source: `docs/reference/field-manual/mockups/styles.css`).
- Fonts: Instrument Serif (display), Newsreader (body), DM Mono (labels), loaded with `next/font` in
  `app/(site)/[locale]/layout.js`.
- Styles: plain CSS modules beside each component in `components/`. No CSS framework.
- Social images: `lib/ogTemplate.js`. Tagline: `lib/tagline.js`.

## Choices already made

- Text in terracotta or teal uses the `-ink` token; all text clears WCAG AA (`e2e/site-contrast.spec.js`).
- Each series has one colour and code prefix: Off the Rails terracotta `OTR`, Practical teal `FIX`, Nico's Notes ink
  `NOTE` (`lib/series.js`).
- Dates show the date only, never the weekday.
- No horizontal overflow at 360px (`e2e/site-overflow.spec.js`); phones get their own layout, with main breakpoints
  at 980px and 700px (`SPEC.md`, Responsive).
- Spanish runs longer and may wrap further, but must not clip (`SPEC.md`).
- Series indexes and the home "Recent files" use a magazine layout; archive search stays as rows
  (`docs/plans/magazine-indexes-2026-11-04/BRIEF.md`).
- Motion is restrained, with no scroll spectacle. The About loop graphic plays once, and reduced motion shows the
  final state (`docs/plans/about-loop-2026-11-04/BRIEF.md`, `components/LoopMotion.js`).
- The About column is centred; its paragraphs stay left-aligned (same brief).
- One plain-text byline for every series, with no avatar (`components/Byline.js`, `docs/agent-notes.md`).
