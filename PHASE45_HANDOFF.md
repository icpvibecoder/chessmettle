# ChessAnvil Phase 45 — Major Engine Strength Release handoff

This package resumes the interrupted upgrade from the latest **Phase 45 training-runtime-optimized source** and applies the attached Major Engine Strength Release requirements without creating Phase 46.

## What changed in this revision

1. **Finished objective call-path wiring**
   - Central objective `evaluate()` defaults to Phase 45 Deep.
   - Imported automated reviews use Deep with reconstructed chronological history.
   - Analysis PGNs carry base/start position + UCI move history; standalone FENs explicitly remain history-incomplete.
   - Maximum game requests carry start FEN, move history and repetition evidence.
   - A dedicated source audit checks remaining objective consumers and prevents direct `StockfishAdapter` construction outside the centralized hook.

2. **Repaired Maximum request accounting**
   - Added one monotonic hard abort deadline for the entire review.
   - Startup/provider/restricted-search time is charged against the same request budget.
   - Final unrestricted Stockfish search keeps a reserve; auxiliary work is skipped if the reserve cannot be protected.
   - Native/Lc0/human provider output remains separate evidence rather than a score vote.

3. **Added an actual optional native service path**
   - `training/phase45/scripts/native_stockfish_gateway.py`
   - `src/frontend/src/lib/phase45/native-stockfish-provider.ts`
   - `training/phase45/deploy/NATIVE_GATEWAY.md`
   - `training/phase45/deploy/nginx-phase45-native.example.conf`
   - `training/phase45/scripts/smoke_native_gateway.py`

   This is outside ICP, requires an owned trusted gateway, keeps browser secrets out of the bundle, bounds work, validates legal position/history/searchmoves, hashes the native binary and reports real engine/net/options/Syzygy hits. Browser analysis remains the fallback when the service is absent.

4. **Added bounded legal teacher generation**
   - `training/phase45/scripts/generate_teacher_positions.py`
   - deterministic seed/resource caps
   - exact six-field FEN and UCI history
   - engine binary SHA/identity/default net provenance
   - legal-move validation
   - search-reference labels explicitly not treated as solved truth

5. **Preserved all existing training/runtime optimization work**
   - Stage A/B NNUE experiments
   - broad-only/mixed/staged comparison
   - `.nnue` runtime smoke
   - native/WASM performance separation
   - isolated bounded SPSA
   - independent statistical qualification
   - champion/rollback rules

## Source evidence executed here

PASS:

- `node src/frontend/scripts/phase45-audit.mjs`
- `node src/frontend/scripts/phase45-objective-callpath-audit.mjs`
- `node src/frontend/scripts/phase45-prior-compat-audit.mjs`
- `python3 training/phase45/scripts/verify_manifests.py`
- `python3 training/phase45/scripts/verify_followup.py`
- `node src/frontend/scripts/verify-stockfish-assets.mjs`
- `node src/frontend/scripts/deployment-baseline-audit.mjs`
- `node src/frontend/scripts/phase37-39-audit.mjs --source-only`
- `node src/frontend/scripts/final-release-audit.mjs --source-only`
- `tsc -p src/frontend/tsconfig.phase45-core.json --noEmit --pretty false`
- Python syntax validation for Phase 45 Python tooling
- shell syntax validation for the UserLAnd validator and native build launcher

REVIEW:

- `verify-phase45-engine-assets.mjs`: full Stockfish 19 assets not present.
- `vendor-phase45-stockfish.mjs`: acquisition attempted; failed with `getaddrinfo EAI_AGAIN api.github.com` in this source environment.
- security source scan checks passed but the script correctly blocked on missing production `dist/`; built security remains REVIEW.
- no native Stockfish binary / `python-chess` runtime available here for live native gateway inference.
- no GPU training, custom `.nnue`, SPSA games, full-vs-Lite strength match, Lc0/Maia inference, expert benchmark review or human trial was fabricated.

Actual logs are packaged under `phase45-major-evidence/logs/`.

## Historical guardrail compatibility

The original Phase 40–44 manifest remains untouched. Its byte-level baseline has one intentional Phase 45 exception:

`src/frontend/src/pages/AnalysisPage.tsx`

The attached Major Engine Strength Release explicitly requires the analysis UI to propagate legal starting position/move history and engine provenance into the selected full-engine tier. The new compatibility audit verifies **101 other Phase 40–44 protected files remain byte-identical** and validates the required overlay tokens. The legacy Phase 40–44 audit is therefore recorded as REVIEW rather than being falsely called PASS or having its old manifest rewritten.

## UserLAnd validation

```bash
chmod +x PHASE45_VALIDATE_USERLAND.sh
./PHASE45_VALIDATE_USERLAND.sh
```

The validator attempts full Stockfish 19 acquisition by default. For predownloaded audited assets:

```bash
PHASE45_STOCKFISH_ASSET_DIR=/path/to/audited/stockfishjs19-assets \
  ./PHASE45_VALIDATE_USERLAND.sh
```

Optional native service smoke:

```bash
python3 -m venv .venv-phase45
. .venv-phase45/bin/activate
pip install -r training/phase45/requirements.txt

python3 training/phase45/scripts/native_stockfish_gateway.py \
  --stockfish /path/to/pinned-stockfish-19 \
  --host 127.0.0.1 --port 8765 --allow-loopback-no-proxy

PHASE45_NATIVE_GATEWAY_URL=http://127.0.0.1:8765 \
PHASE45_NATIVE_EXPECTED_SHA256=<actual-stockfish-sha256> \
  ./PHASE45_VALIDATE_USERLAND.sh
```

Optional bounded teacher-generation evidence:

```bash
PHASE45_RUN_TEACHER_PILOT=1 \
PHASE45_TEACHER_ENGINE=/path/to/pinned-stockfish-19 \
  ./PHASE45_VALIDATE_USERLAND.sh
```

Deployed browser evidence:

```bash
PHASE45_ORIGIN=https://your-deployed-origin.example \
  ./PHASE45_VALIDATE_USERLAND.sh
```

If all blocking code/build gates pass, the validator emits:

- `~/chessanvil-phase45-major-engine-validated.zip`
- `~/chessanvil-phase45-major-engine-validated.zip.sha256`

REVIEW evidence remains REVIEW after packaging until the corresponding real runtime/training/benchmark run exists.
