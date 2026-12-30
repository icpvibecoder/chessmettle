# ChessAnvil Phase 45 — Major Engine Strength Release — Source Verification

Revision: `major-engine-strength-release-2026-10-02`

## PASS in this source environment

- Phase 45 major-engine source audit.
- Objective-engine call-path audit.
- Provider/training manifest honesty audit.
- Training/runtime follow-up audit.
- Quick/Lite Stockfish asset integrity.
- Caffeine deployment baseline source audit.
- Phase 37–39 source feature audit.
- Final-release source audit.
- Focused Phase 45 core TypeScript compile.
- Python syntax checks for Phase 45 native/training/evaluation scripts.
- Shell syntax checks for `PHASE45_VALIDATE_USERLAND.sh` and native-build tooling.
- Prior-phase compatibility audit: **101 Phase 40–44 protected files remain byte-identical**; only `AnalysisPage.tsx` is intentionally overlaid for the required Phase 45 history/provenance integration; the historical manifest remains unchanged.
- Objective consumer audit confirms direct `StockfishAdapter` construction remains centralized in `use-stockfish.ts`; objective analysis defaults to Phase 45 Deep while ordinary limited-strength sparring remains separate.
- Maximum review now has a real `AbortController`-backed hard end-to-end deadline plus the existing final unrestricted-search reserve.

Executed logs are under `phase45-major-evidence/logs/`.

## REVIEW / unavailable here

### Full browser Stockfish activation

`node src/frontend/scripts/verify-phase45-engine-assets.mjs` returns REVIEW because the full Stockfish 19 single/multithread assets are not vendored.

A fresh acquisition attempt was executed:

```text
node src/frontend/scripts/vendor-phase45-stockfish.mjs
```

It failed in this container with:

```text
getaddrinfo EAI_AGAIN api.github.com
```

Therefore no full binary/hash/runtime state was fabricated or promoted.

### Native service

The native gateway/client/deployment source is present and syntax-valid, but this container has no native `stockfish` binary and no installed `python-chess`. Live UCI identity, gateway auth, native Syzygy and inference remain REVIEW.

### Production/runtime gates

The security script passes its source checks but reports BLOCK on missing Vite `dist/`, so **built-dist security is REVIEW**, not PASS. `pnpm`/project dependency-backed Biome/Vitest/full typecheck/build and the Caffeine CLI gates were not executed here and remain UserLAnd gates.

### Empirical/training gates

No GPU NNUE training, custom `.nnue` export, SPSA match run, full-vs-Lite match, hybrid/native/custom challenger match, Lc0/Maia live inference, expert-reviewed benchmark corpus or controlled player trial was run. No Elo, strength, player-improvement, parity or superiority claim is made.

## Historical Phase 40–44 audit note

The original Phase 40–44 audit includes a byte-hash requirement for `AnalysisPage.tsx`. The new attached Phase 45 Major Engine specification explicitly requires modifying that integration page to carry real history/provenance. Rather than rewriting the historical manifest, this package keeps it intact and uses `phase45-prior-compat-audit.mjs` to prove all other protected files unchanged and validate the exact required overlay. The legacy Phase 40–44 audit is therefore REVIEW for this same-phase extension.

## Full evidence status

See:

- `PHASE45_MAJOR_ENGINE_STATUS.json`
- `PHASE45_PROVIDER_READINESS.json`
- `PHASE45_PASS_REVIEW_BLOCK.md`
- `PHASE45_VALIDATE_USERLAND.sh`
