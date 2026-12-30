# ChessMettle C5.4 + C5.5 Handoff

Date: 2026-10-06
Baseline: `chessmettle-repair-c5-1-3-gate-evidence-assessment-source-ready.zip`
Audit contract: `ChessMettle-C5-Audit-2026-10-06.md`

## Scope

This cumulative pass closes the remaining source-level C5.4/C5.5 findings from the independent audit:

- F09 — nested/annotated PGN interoperability
- F10 — ordinary Stockfish repetition-history loss
- F12 — misleading engine/provider readiness semantics
- F16 — strict-FEN versus real-game reachability boundary
- F13 — non-reciprocal x-default hreflang
- F14 — repeated localized hub bodies and thin initial HTML

It does **not** claim C5.6 live production certification.

## C5.4 — Engine, PGN and interoperability truth

### PGN parser
- Replaced one-layer variation stripping with a bounded structural parser.
- Supports nested RAVs, brace/semicolon comments, move-number prefixes, NAGs (including attached `$N`), escaped tag values and movetext results.
- Rejects unmatched/unterminated RAV/comment structures and excessive input/depth/token counts.
- Enforces Result-tag versus movetext-result consistency.
- Enforces PGN `SetUp "1"` / `FEN` consistency before replay.
- Replay reports malformed input without partial learning writes.

### Engine history semantics
- `StockfishAdapter` accepts the same validated Phase45 position context used by the stronger analysis path.
- Full standard-game history emits `position startpos moves ...`.
- FEN-origin history emits `position fen <base> moves ...` when reconstructable.
- Bare or mismatched FEN history fails closed to the exact current FEN and remains `historyComplete:false`.
- Objective Lite fallback now preserves the supplied position context.

### FEN evidence boundary
- Strict FEN validation remains a board-position legality/consistency check, not a retrograde proof.
- Added a separate standard-game reachability assessment using conservative material/promotion-budget checks.
- Composed/materially unreachable positions remain analyzable.
- Those positions are excluded from real-game learning evidence and automated review evidence.

### Provider/readiness truth
- Quick readiness requires an actual UCI handshake and successful search, not a hard-coded flag.
- Deep/Maximum distinguish manifest presence from search verification.
- Lc0/Maia distinguish configured-but-unverified from operational.
- Syzygy is no longer certified by `navigator.onLine`; it is labelled optional remote root probing until a valid provider response is verified.
- The UI renders provider-specific reasons instead of generic fallback copy.

## C5.5 — SEO, crawler and static-content qualification

### x-default reciprocity
- Hydrated `/` uses the registry-driven `site.home` alternate cluster.
- The prerendered root page receives reciprocal `en`, `fr`, `ru`, `zh-Hans` and `x-default` links.
- The built multilingual audit now explicitly verifies the root alternate cluster and reciprocal localized-home x-default links.

### Static crawler content
- `/`, `/analysis`, `/openings`, `/endgames` and `/chess-rules` now prerender meaningful topic-specific sections rather than a minimal shell.
- Static-prerender simulation measured 102–128 whitespace tokens in each of those `<main>` bodies, with three substantive H2 sections each.

### Localized hubs
- Replaced the repeated six-section body across all 32 published hub-locale combinations.
- Openings, endgames, tactics, strategy, training, analysis, glossary and features now have topic-specific key ideas, positions, mistakes, exercises and ChessMettle insights in every published locale.
- No new indexable URLs were introduced.

### Deployment freshness
- Service-worker cache namespace advanced to `chessmettle-static-v1-c5-5` so a later deployment cannot retain pre-C5.5 static content.

## Validation completed in this environment

- C5.4/C5.5 source contracts: **33/33 PASS**
- C5.4/C5.5 executable runtime probes: **16/16 PASS**
- C5 adversarial probes: **23/23 PASS**
- C5 base source contracts: **53/53 PASS** (and it invokes C5.4/C5.5 gates)
- TypeScript/TSX syntax sweep: **404 files / 0 failures**
- Focused semantic TypeScript graph for modified engine/chess/domain files: **PASS**
- Temporary clean prerender: **240 legacy public routes + 96 localized routes / 24 semantic clusters**
- Multilingual built SEO audit on the temporary prerender: **PASS**
- R1 source: **32/32 PASS**
- R1 behavioral: **19/19 PASS**
- R2: **48/48 PASS**
- R3: **42/42 PASS**
- R4: **54/54 PASS**
- R5 content: **276/276 PASS**
- R5 launch: **21/21 PASS**
- C1: **22/22 PASS**
- C2 source/runtime: **22/22 + 22/22 PASS**
- C3 source/runtime: **30/30 + 29/29 PASS**
- C4 source/runtime: **24/24 + 8/8 PASS**
- Phase 8 source qualification: **8/8 PASS**
- Engine activation source gate: **15/15 PASS**
- Corpus/reference: **20 PASS / 0 BLOCK**
- Search/mobile: **143/143 PASS**
- Ads configuration: **PASS**
- Stockfish asset verification: **PASS**

## Release status

**BLOCK / official connected gates pending.**

This environment has no installed `pnpm` and Corepack cannot fetch it because DNS resolution of `registry.npmjs.org` fails with `EAI_AGAIN`. Therefore the exact official `pnpm typecheck`, `pnpm test`, `pnpm check`, and clean `pnpm build` commands have not been demonstrated on this exact revision here.

The release-status contract remains fail-closed:
- `sourcePass:false`
- `officialPass:false`
- `productionPass:false`
- `adversarialPass:true`

C5.6 still requires the live/deployed browser, physical-device, accessibility, Internet Identity/account isolation, canister/upgrade, PWA/offline/update, persistence and final-origin checks.
