# ChessAnvil Phase 45 offline training workspace

This workspace implements reproducible acquisition/verification/training/evaluation plumbing. It does **not** claim a model is trained merely because a source, provider adapter or config exists. The controlling source is `docs/phase45/ChessAnvil-Phase45-Training-Sources.md` (Maximum Engine + Real Model Integration revision).

Source-handoff state remains **REVIEW** for full-engine runtime, external providers and trained task models until real artifacts and evidence exist. The current handoff has zero acquired training files, zero newly trained models, zero expert-reviewed benchmark positions and zero controlled player trials.

## Safe sequence

1. `python3 training/phase45/scripts/verify_manifests.py`
2. Acquire only bounded, version-pinned shards after checking file-level rights/revision and recording SHA-256 + teacher settings.
3. `python3 training/phase45/scripts/audit_jsonl.py --input ... --target human_move --max-records 250000`
4. Normalize legal standard chess with full six-field FEN and relevant history; preserve missing clocks/provenance.
5. Deduplicate by game/player/time/near-duplicate position family and freeze final holdouts **before** iterative hard-case mining.
6. Keep objective, human action, clock/risk, teaching and learning-outcome labels separate.
7. Run a bounded pilot on suitable native/GPU compute outside ICP. For NNUE, pin compatible `nnue-pytorch`, architecture/features/export and intended Stockfish build.
8. Run native/export parity checks and task-specific held-out evaluation.
9. Run equal-resource full-Stockfish comparisons and model/controller ablations; account for provider overhead and reallocate saved compute to the baseline.
10. Register a challenger only with artifact hash, runtime evidence, provenance and benchmark report. Promote only after all relevant gates pass; otherwise keep champion/rollback.

`run_pipeline.sh` stays dry-run by default. It never downloads an uncontrolled corpus, provisions/bills GPU services, uploads private user evidence, or claims a checkpoint exists because a URL was listed.

## Training + runtime optimization follow-up

The follow-up adds **runnable but non-promoting** experiment harnesses. They do not download data, provision compute, submit public Fishtest jobs, or claim a trained model.

### Stage A — broad Stockfish-compatible NNUE pilot

Dry-run/audit:

```bash
python3 training/phase45/scripts/run_nnue_experiment.py \
  --config training/phase45/configs/nnue-stage-a.json \
  --binpack /path/to/audited-broad.binpack
```

Actual run (only after pinning a v19-compatible official trainer/config and audited data):

```bash
NNUE_PYTORCH_DIR=/path/to/pinned/nnue-pytorch \
python3 training/phase45/scripts/run_nnue_experiment.py \
  --config training/phase45/configs/nnue-stage-a.json \
  --binpack /path/to/audited-broad.binpack \
  --trainer-config /path/to/reviewed-v19-compatible.yaml \
  --execute
```

### Stage B — compatible hard-case/Lc0-derived continuation + ordinary replay

Use `configs/nnue-stage-b.json` only after a real Stage A checkpoint has been selected and all converted inputs have rights/checksum/conversion manifests. The Stage B config deliberately retains ordinary replay and freezes final tests.

### Actual `.nnue` smoke test

After export, verify the artifact in the intended Stockfish build:

```bash
python3 training/phase45/scripts/verify_nnue_artifact.py \
  --engine /path/to/pinned/stockfish19 \
  --nnue /path/to/challenger.nnue \
  --nodes 50000 \
  --report training/phase45/results/nnue-smoke.json
```

A native smoke does **not** prove the browser/WASM build. Run the target worker smoke separately before activation.

### Native build/speed profiles

Dry-run build command:

```bash
STOCKFISH_SRC=/path/to/pinned/stockfish19 \
training/phase45/scripts/build_native_stockfish.sh avx2
```

Execute only after CPU compatibility is known:

```bash
PHASE45_EXECUTE_BUILD=1 STOCKFISH_SRC=/path/to/pinned/stockfish19 \
training/phase45/scripts/build_native_stockfish.sh avx2
```

Repeated native UCI benchmark:

```bash
python3 training/phase45/scripts/benchmark_uci_runtime.py \
  --engine /path/to/stockfish \
  --profile avx2 \
  --movetime-ms 1000 --threads 4 --hash-mb 128 --repetitions 5 \
  --report training/phase45/results/runtime-avx2.json
```

Do not compare native NPS directly with browser-worker NPS as if they were the same runtime. WASM must be measured independently on the target browser/device. Speed alone cannot promote strength changes.

### Bounded isolated SPSA

The supplied SPSA config intentionally contains placeholder parameter names, so execution is blocked until source-compatible Stockfish 19 tunables and bounds are reviewed and pinned.

Dry-run:

```bash
python3 training/phase45/scripts/run_spsa.py \
  --config training/phase45/configs/spsa-search-tuning.json
```

After replacing placeholders with reviewed source-compatible parameters and providing a local match runner:

```bash
python3 training/phase45/scripts/run_spsa.py \
  --config training/phase45/configs/spsa-search-tuning.json \
  --runner /path/to/local_match_runner.py --execute
```

Independent W/D/L decision example:

```bash
python3 training/phase45/scripts/evaluate_match_sprt.py \
  --wins 0 --draws 0 --losses 0
```

Replace the zero counts with actual balanced validation results. Inconclusive results remain REVIEW. Search tuning stays isolated from NNUE changes so any gain can be attributed.

Compare completed NNUE run reports without auto-promotion:

```bash
python3 training/phase45/scripts/compare_nnue_runs.py \
  --run /path/to/broad.json --run /path/to/mixed.json --run /path/to/staged.json \
  --report training/phase45/results/nnue-comparison.json
```

The SPSA coordinator includes a local command adapter. After reviewing source-compatible parameters, set an explicit local match command that emits `{\"score\":...,\"games\":...}` on its final line:

```bash
export PHASE45_MATCH_COMMAND='/path/to/reviewed_match_tool --params '\''{params_json}'\'' --games {games} --seed {seed}'
python3 training/phase45/scripts/run_spsa.py \
  --config training/phase45/configs/spsa-search-tuning.json \
  --runner training/phase45/scripts/local_match_runner.py --execute
```

For a deployed browser worker smoke after full assets are present:

```bash
PHASE45_ORIGIN=https://your-deployed-origin.example PHASE45_BROWSER_MODE=single \
  node src/frontend/scripts/phase45-browser-worker-smoke.mjs
PHASE45_ORIGIN=https://your-deployed-origin.example PHASE45_BROWSER_MODE=multi \
  node src/frontend/scripts/phase45-browser-worker-smoke.mjs
```

The multithread smoke explicitly checks `crossOriginIsolated` and `SharedArrayBuffer`; it cannot certify Maximum from static files alone.

## Major engine strength release follow-up

This same-phase revision connects the remaining objective-analysis call paths,
adds one monotonic Maximum-review deadline, and supplies an optional owned
native Stockfish service path. It does **not** mark full Stockfish/Lc0/Maia or
any trained challenger operational without real artifacts and live evidence.

### Full browser Stockfish 19

Acquire from the pinned `stockfish.js` v19.0.0 release when network access is
available, or provide an audited local directory containing the exact four full
assets:

```bash
node src/frontend/scripts/vendor-phase45-stockfish.mjs
# or
PHASE45_STOCKFISH_ASSET_DIR=/path/to/audited/v19-assets \
  node src/frontend/scripts/vendor-phase45-stockfish.mjs
node src/frontend/scripts/verify-phase45-engine-assets.mjs
```

Static hashes are not live inference evidence. Run the deployed worker smoke for
single and multithread variants before calling Deep/Maximum operational.

### Optional native Stockfish service

```bash
python3 -m venv .venv-phase45
. .venv-phase45/bin/activate
pip install -r training/phase45/requirements.txt
python3 training/phase45/scripts/native_stockfish_gateway.py \
  --stockfish /path/to/pinned-stockfish-19 \
  --host 127.0.0.1 --port 8765 --allow-loopback-no-proxy
```

For production, remove `--allow-loopback-no-proxy` and place the service behind
a trusted authenticated reverse proxy. See
`training/phase45/deploy/NATIVE_GATEWAY.md` and the Nginx example. The browser
stores no provider secret; service use is optional and local browser analysis
remains available.

### Bounded legal teacher/self-play pilot

```bash
python3 training/phase45/scripts/generate_teacher_positions.py \
  --engine /path/to/pinned-stockfish-19 \
  --output training/phase45/results/teacher-pilot.jsonl \
  --games 4 --max-plies 120 --teacher-nodes 20000 --play-nodes 5000 \
  --seed 450019
```

The generator records exact UCI history, six-field FEN, engine SHA-256, UCI
identity/default EvalFile, seed and node budgets. Its labels are explicitly
`teacher-search-reference-not-solved-ground-truth`; audit/convert them before
any NNUE training input is produced.
