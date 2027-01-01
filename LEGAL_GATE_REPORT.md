# Legal gate report — highermathguide.com (2027-01)

Branch: `legal-gate-2027-01` (draft PR only; do not merge or deploy).  
Operator: Joshua Israel Ventures LLC (Florida LLC).  
Scope note: this is a low-risk educational site. Live Cloudflare Pages content can be ahead of `main`; live currently loads `gtag.js` and AdSense `pagead2` on first paint while this branch gates analytics/beacon until Accept and keeps AdSense detached. Porting to live is an owner step after review.

## Overlapping open PRs (do not merge this gate into them)

| PR | Title | Overlap |
| --- | --- | --- |
| #83 | Add method calculators: parts, separable ODEs, matrix inverse | Pending content PR; may need consent/beacon snippet rebase after this gate |
| #79 | Load GA4 with Consent Mode v2 | Conflicts with this gate: #79 loads gtag before consent with non-EEA analytics default granted; this branch prefers no gtag/ads/beacon fetch until Accept |
| #77–#82 | Calculator/content/SEO open PRs | Low direct overlap; any HTML touch must keep the gated consent bootstrap |

## Issue table

| domain | exact URL | observed issue | priority | current evidence | fix made | test results | unresolved requirement / owner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| highermathguide.com | https://highermathguide.com/ (live) vs repo | Live-ahead divergence: live loads `gtag.js` and `pagead2...adsbygoogle.js` on every page; repo had GA after Accept and AdSense detached | P0 | Live home HTML includes both script tags; repo `scripts/audit-site.js` forbids AdSense script and pre-consent gtag | Branch keeps conservative gate (no gtag/AdSense/CF beacon fetch until Accept); privacy/disclaimer/about text updated to match repo behavior; noted live-only port | Consent test JSON records live vs local; local gate passes | Joshua: port branch to live / reject #79 advanced defaults if gate is desired |
| highermathguide.com | sitewide consent | Missing GPC handling; `page_location` not stripped; Cloudflare beacon always fetched; Accept visually stronger than Reject | P0 | Prior bootstrap lacked `globalPrivacyControl` / `page_location`; static beacon HTML; CSS made Reject transparent | Bootstrap: GPC→denied, `page_location` origin+path only, CF beacon loadCf after Accept; equal Accept/Reject styles; banner copy updated | `node scripts/consent-test.mjs` (local US, EEA-like, GPC) | Certified CMP still required before personalized EEA/UK/CH AdSense — Joshua |
| highermathguide.com | https://highermathguide.com/privacy/ | Privacy claimed “The Google AdSense script stays on each page” while repo AdSense was detached; CF described as always present | P0 | Repo privacy text before fix | Privacy rewritten effective 1 January 2027 to match gated GA/CF, detached AdSense, GPC, query strip, FormSubmit, local calculator inputs | `node scripts/legal-pages-check.mjs` | Counsel: review FormSubmit as processor / DPA if needed |
| highermathguide.com | calculators (all) | Calculator correctness / overconfidence risk | P1 | Educational tools; unit tests in `scripts/test-*.js`; disclaimer already warned estimates | Strengthened disclaimer + calculators index `edu-note` on IEEE/float limits and non-CAS scope; left tools online (learning aids, not hazardous procedures) | Ran calculator unit tests + legal-gate | Qualified engineer spot-check of symbolic edge cases — optional owner |
| highermathguide.com | explainers / pathways | Copied textbook or problem-set content | monitor | About/original policy; citations to OCW/Hefferon/OpenStax; no pasted textbook chapter text found in spot review | No content hold; AI image captions labeled where photo-style figcaptions pointed at image-policy | Spot review + legal-gate | Counsel if a specific work is alleged; DMCA path already on `/copyright/` |
| highermathguide.com | audience / COPPA | Student / AP Calc signals; child-directed? | P1 | Pathways AP Calc AB bridge; privacy children section; no child games/classroom ID collection | Privacy children section clarifies higher-math / high-school+ college general audience, not under-13 directed | Legal-pages check | Counsel COPPA classification if marketing shifts younger — Joshua |
| highermathguide.com | math a11y (KaTeX) | Prompt asked MathJax/aria; site uses KaTeX auto-render HTML-only | P1 | `renderMathInElement` without MathML output | `output:'htmlAndMathml'` on KaTeX pages; axe sample on home, privacy, matrix-2x2 | `node scripts/a11y-scan.mjs` | Manual screen reader pass — Joshua / a11y specialist |
| highermathguide.com | assets / licenses | Need asset-level manifest | P1 | `data/image-licences.json` AI-owned claims | Added `license-manifest.csv` (images + KaTeX + GA + CF + AdSense ID + FormSubmit) | Manifest present; legal-gate image licence rules still pass | Attribution ≠ permission; AI ownership claims remain publisher assertions — counsel |
| highermathguide.com | ads.txt | Repo ads.txt was empty while live listed pub-5681559774142917 | P1 | Empty repo file vs live ads.txt | Restored publisher line; AdSense **script** remains detached until approval | File restored; audit still fails if AdSense script re-added | Joshua: keep script off until approval + CMP plan |
| highermathguide.com | https://highermathguide.com/terms/ | Terms / LLC operator naming | no finding | LLC named; Florida governing law | Left adequate | Legal-pages check | — |
| highermathguide.com | https://highermathguide.com/copyright/ | DMCA / corrections path | no finding | DMCA via contact form documented | Left adequate | Legal-pages check | — |
| highermathguide.com | https://highermathguide.com/contact/ | Form posts to FormSubmit | monitor | `formsubmit.co` endpoint in form action | Documented in privacy + license manifest; no new fields | Manual review | Processor terms / retention — counsel |
| highermathguide.com | paid checkout / affiliates | Paid product? | no finding | README/about: no paid product; affiliates not used now | No hold needed | Content review | — |
| highermathguide.com | hazardous procedures | N/A for this domain’s P0 harm list | no finding | Math education only | None | Scope review | — |

## Tests run

- `node scripts/legal-gate.js` — pass
- `node --test tests/legal-gate.test.js` — 10/10 pass
- Calculator unit tests under `scripts/test-*.js` — all pass
- `node scripts/legal-pages-check.mjs` — pass (7 legal pages; LLC named; privacy matches gated build)
- `node scripts/consent-test.mjs` — local US / EEA-like / GPC: **0** tracking before interaction, after Reject, after withdraw; Accept loads gtag + Cloudflare beacon only; equal Accept/Reject styles. Live: tracking before consent (gtag + AdSense + beacon); unequal button styles; **live-only, port required**. Real geo-IP cannot be simulated.
- `node scripts/a11y-scan.mjs` — axe: 0 violations on `/`, `/privacy/`, `/calculators/matrix-2x2.html`; matrix page emitted MathML (`math` nodes = 34). Not a WCAG conformance claim.
- `node scripts/audit-site.js` — run after commit (sitemap lastmod vs git)
- Link checks covered by `audit-site.js` crawl of href/src

## Unresolved (owners)

1. **Joshua** — Deploy/port decision; live currently more permissive than this branch; do not merge #79 if conservative gate is desired.  
2. **Joshua** — Re-enable AdSense only after account approval + EEA certified CMP plan.  
3. **Counsel** — FormSubmit processor posture; COPPA if audience marketing changes; AI-image ownership assertions.  
4. **Qualified engineer / instructor (optional)** — Deeper calculator edge-case review beyond existing unit tests.

This report does not claim zero risk or legal compliance.
