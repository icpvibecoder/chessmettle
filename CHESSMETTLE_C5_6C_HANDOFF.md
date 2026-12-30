# ChessMettle C5.6C — Final Release / Production Qualification

Date: 2026-10-06
Base: `chessmettle-repair-c5-6b-evidence-assessment-source-ready.zip`
Residual audit basis: `ChessMettle-C5.4-C5.5-Residual-Audit-2026-10-06.md`

## Scope

C5.6C completes the source-side final-certification architecture without manufacturing production evidence. It preserves the C5.6A/B regression and evidence repairs, the real predecessor backend baseline, CaffeineAI/ICP structure, configured production-origin policy, legacy storage continuity and fail-closed optional engine/corpus claims.

## Final evidence chain

C5.6C adds one release-bound certification chain:

1. compute one source identity for the exact extracted candidate;
2. run the C5 source/adversarial gates;
3. run the four official `pnpm typecheck`, `pnpm test`, `pnpm check`, `pnpm build` gates on that same source identity;
4. require the built-output audit;
5. require physical-device performance evidence;
6. require R5 runtime/operator evidence;
7. require C5 account/accessibility/PWA/operator evidence;
8. run a final deployed-origin crawl;
9. hash every evidence report into one release evidence manifest bound to the source identity, release ZIP SHA-256 and deployed origin;
10. issue production certification only when the final audit verifies every bound report and the genuine predecessor baseline.

The final certification gate refuses to PASS when evidence is missing, from a different source identity, hash-mismatched, or attached to a different deployed origin.

## Live-origin qualification

`repair-c56c-live-origin-audit.mjs` checks the exact final HTTPS origin for:

- `/` and `/en/` HTTP 200;
- `robots.txt`, `sitemap.xml`, `site.webmanifest`, `sw.js`, `offline.html` availability;
- a genuine HTTP 404 for an unknown route;
- root canonical matching the final origin;
- reciprocal `en`, `fr`, `ru`, `zh-Hans` and `x-default` home alternates;
- robots advertising the final-origin sitemap;
- sitemap containing final-origin URLs;
- no canonical on the tested 404 body;
- deployed `env.json` being valid JSON without `undefined` backend/project/II placeholders;
- HTML Content-Type and observation of HSTS when present.

HSTS absence is recorded for review rather than blindly failed because boundary/CDN policy may vary. Undefined production environment values are a hard block.

## R11 remaining static-content repair

The residual audit found several public hubs with very little initial HTML. C5.6C adds substantive, topic-specific prerender sections and direct item links without expanding the URL inventory:

- `/games`: model-study workflow, transfer to own games, exposure/mastery boundary;
- `/learn`: concept-to-board workflow, guided vs blind training, weakness review;
- `/puzzles`: forcing-move calculation, durable reveal status, difficulty structure;
- `/data`: versioned educational datasets, provenance requirements, fail-closed scale/provider claims.

Fresh diagnostic prerender results:

- `/games`: ~151 main-content words, 8 direct study links;
- `/learn`: ~158 words, 8 direct lesson links;
- `/puzzles`: ~141 words, 5 direct practice links;
- `/data`: ~116 words, 3 direct methodology/source/research links.

The prerender emitted all 240 legacy crawlable public routes. No URL-count expansion was introduced.

## Cache/update boundary

The service-worker static cache namespace advances to `chessmettle-static-v1-c5-6c` so a deployment does not retain pre-C5.6C public shells.

## Validation completed in this build environment

- C5.6C source audit: 29/29 PASS
- C5 base source audit: 53/53 PASS
- C5.4/C5.5 source audit: 33/33 PASS
- C5.4/C5.5 runtime probes: 16/16 PASS
- C5.6A regression probes: 7/7 PASS
- C5.6B source audit: 22/22 PASS
- C5.6B runtime probes: 12/12 PASS
- C5 adversarial probes: PASS
- R1/R2/R3/R4/R5 inherited source gates: PASS
- Phase 8 source: 8/8 PASS
- Engine activation: 15/15 PASS
- Corpus/reference: 20 PASS / 0 BLOCK
- Search/mobile: 143/143 PASS
- Ads configuration: PASS
- Stockfish asset integrity: PASS
- TypeScript/TSX parser sweep: 406 files / 0 syntax failures
- Diagnostic legacy prerender: 240 routes PASS
- C5.6C live audit with no origin: correctly BLOCKS
- C5.6C final audit with no bound evidence manifest: correctly BLOCKS

## Certification status

**BLOCK / PRODUCTION PENDING.**

The current execution environment cannot obtain the project pnpm/dependency tree because Corepack cannot resolve `registry.npmjs.org` (`EAI_AGAIN`). Therefore the exact four official project commands are not being represented as PASS here. The final C5.6C ZIP has also not been deployed, so final-origin, Internet Identity, two-principal isolation, cloud round-trip/deletion, physical-device, accessibility, PWA lifecycle and live backend environment evidence cannot truthfully be certified in this source-build session.

Run `CHESSMETTLE_C5_6C_VALIDATE_USERLAND.sh` against the exact exported ZIP after supplying the final archive SHA-256, final deployed origin and required device/operator evidence. Production certification is emitted only if every bound gate passes.
