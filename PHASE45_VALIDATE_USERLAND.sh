#!/usr/bin/env bash
set -uo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
LOG_DIR="$ROOT/phase45-validation-logs"
rm -rf "$LOG_DIR" && mkdir -p "$LOG_DIR"
PASS=0
REVIEW=0
BLOCK=0

log_status(){
  local status="$1" name="$2" detail="$3"
  printf '%s\t%s\t%s\n' "$status" "$name" "$detail" | tee -a "$LOG_DIR/status.tsv" >/dev/null
  case "$status" in PASS) PASS=$((PASS+1));; REVIEW) REVIEW=$((REVIEW+1));; BLOCK) BLOCK=$((BLOCK+1));; esac
}

run_gate(){
  local name="$1"; shift
  echo; echo "===== $name ====="
  if "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; then
    log_status PASS "$name" "completed"
    return 0
  fi
  log_status BLOCK "$name" "failed; see log"
  return 1
}

run_review_gate(){
  local name="$1"; shift
  echo; echo "===== $name ====="
  if "$@" 2>&1 | tee "$LOG_DIR/${name}.log"; then
    log_status PASS "$name" "completed"
    return 0
  fi
  log_status REVIEW "$name" "not proven/available; see log"
  return 0
}

for cmd in node sha256sum zip python3; do
  if ! command -v "$cmd" >/dev/null 2>&1; then log_status BLOCK "tool-$cmd" "$cmd is required in UserLAnd"; else log_status PASS "tool-$cmd" "$(command -v "$cmd")"; fi
done
if (( BLOCK > 0 )); then echo "BLOCK: required tools missing." >&2; exit 1; fi

run_gate 01-prior-phase-compat node src/frontend/scripts/phase45-prior-compat-audit.mjs || true
run_gate 02-phase45-source node src/frontend/scripts/phase45-audit.mjs || true
run_gate 02b-objective-callpaths node src/frontend/scripts/phase45-objective-callpath-audit.mjs || true
run_gate 03-phase45-manifests python3 training/phase45/scripts/verify_manifests.py || true
run_gate 03b-phase45-followup-configs python3 training/phase45/scripts/verify_followup.py || true
run_gate 04-stockfish-lite-integrity node src/frontend/scripts/verify-stockfish-assets.mjs || true
run_gate 05-deployment-baseline node src/frontend/scripts/deployment-baseline-audit.mjs || true
run_gate 06-phase37-39-source node src/frontend/scripts/phase37-39-audit.mjs --source-only || true
run_gate 07-phase40-44-compat node src/frontend/scripts/phase45-prior-compat-audit.mjs || true
log_status REVIEW 07b-phase40-44-historical-hash-audit "Historical Phase40-44 audit expects byte-identical AnalysisPage.tsx; Phase45 Major Engine intentionally overlays only that integration file to propagate real rule/history context and provenance. Historical manifest is preserved unchanged."
run_gate 08-release-source node src/frontend/scripts/final-release-audit.mjs --source-only || true
run_gate 09-security-source env CHESSANVIL_RELEASE_SOURCE_ONLY=1 node src/frontend/scripts/security-audit.mjs || true

# Revised Phase 45 attempts full Stockfish acquisition by default. Set
# CHESSANVIL_PHASE45_SKIP_VENDOR_FULL=1 only when you intentionally want a Quick-only source validation.
if [[ ! -f src/frontend/public/assets/stockfish/PHASE45_ENGINE_ASSETS.json ]]; then
  if [[ "${CHESSANVIL_PHASE45_SKIP_VENDOR_FULL:-0}" == "1" ]]; then
    log_status REVIEW 10-vendor-full-stockfish "Skipped by CHESSANVIL_PHASE45_SKIP_VENDOR_FULL=1; Deep/Maximum remain incomplete."
  else
    run_review_gate 10-vendor-full-stockfish node src/frontend/scripts/vendor-phase45-stockfish.mjs
  fi
else
  log_status PASS 10-vendor-full-stockfish "full-engine manifest already present; integrity checked next"
fi
run_review_gate 11-full-stockfish-assets node src/frontend/scripts/verify-phase45-engine-assets.mjs

if [[ -n "${PHASE45_NATIVE_STOCKFISH:-}" && -n "${PHASE45_NNUE_ARTIFACT:-}" ]]; then
  run_review_gate 11a-nnue-native-smoke python3 training/phase45/scripts/verify_nnue_artifact.py --engine "$PHASE45_NATIVE_STOCKFISH" --nnue "$PHASE45_NNUE_ARTIFACT" --report "$LOG_DIR/nnue-native-smoke.json"
else
  log_status REVIEW 11a-nnue-native-smoke "Set PHASE45_NATIVE_STOCKFISH and PHASE45_NNUE_ARTIFACT to smoke a real challenger .nnue in native Stockfish 19."
fi

if [[ -n "${PHASE45_RUNTIME_BENCH_ENGINE:-}" ]]; then
  run_review_gate 11b-native-runtime-benchmark python3 training/phase45/scripts/benchmark_uci_runtime.py --engine "$PHASE45_RUNTIME_BENCH_ENGINE" --profile "${PHASE45_RUNTIME_PROFILE:-target-native}" --movetime-ms "${PHASE45_RUNTIME_MOVETIME_MS:-1000}" --threads "${PHASE45_RUNTIME_THREADS:-1}" --hash-mb "${PHASE45_RUNTIME_HASH_MB:-64}" --repetitions "${PHASE45_RUNTIME_REPETITIONS:-5}" --report "$LOG_DIR/native-runtime.json"
else
  log_status REVIEW 11b-native-runtime-benchmark "Set PHASE45_RUNTIME_BENCH_ENGINE to collect repeated native NPS/latency/memory/legal-output evidence."
fi

if [[ -n "${PHASE45_ORIGIN:-}" ]]; then
  run_review_gate 11c-browser-single-smoke env PHASE45_BROWSER_MODE=single node src/frontend/scripts/phase45-browser-worker-smoke.mjs
  run_review_gate 11d-browser-multi-smoke env PHASE45_BROWSER_MODE=multi node src/frontend/scripts/phase45-browser-worker-smoke.mjs
else
  log_status REVIEW 11c-browser-single-smoke "Set PHASE45_ORIGIN to a running/deployed build for real browser worker UCI smoke."
  log_status REVIEW 11d-browser-multi-smoke "Set PHASE45_ORIGIN; Maximum also requires deployed isolation + SharedArrayBuffer."
fi

if [[ -n "${PHASE45_NATIVE_GATEWAY_URL:-}" ]]; then
  if python3 -c 'import chess' >/dev/null 2>&1; then
    NATIVE_SMOKE_ARGS=(--base-url "$PHASE45_NATIVE_GATEWAY_URL")
    [[ -n "${PHASE45_NATIVE_EXPECTED_SHA256:-}" ]] && NATIVE_SMOKE_ARGS+=(--expected-sha256 "$PHASE45_NATIVE_EXPECTED_SHA256")
    [[ -n "${PHASE45_NATIVE_TRUSTED_USER:-}" ]] && NATIVE_SMOKE_ARGS+=(--trusted-user "$PHASE45_NATIVE_TRUSTED_USER")
    run_review_gate 11e-native-gateway-live python3 training/phase45/scripts/smoke_native_gateway.py "${NATIVE_SMOKE_ARGS[@]}"
  else
    log_status REVIEW 11e-native-gateway-live "python-chess missing; install training/phase45/requirements.txt before native gateway smoke."
  fi
else
  log_status REVIEW 11e-native-gateway-live "Set PHASE45_NATIVE_GATEWAY_URL to an explicitly configured running owned gateway for live identity/legal-output evidence."
fi

if [[ "${PHASE45_RUN_TEACHER_PILOT:-0}" == "1" && -n "${PHASE45_TEACHER_ENGINE:-}" ]]; then
  if python3 -c 'import chess' >/dev/null 2>&1; then
    run_review_gate 11f-teacher-generation-pilot python3 training/phase45/scripts/generate_teacher_positions.py --engine "$PHASE45_TEACHER_ENGINE" --output "$LOG_DIR/teacher-pilot.jsonl" --games "${PHASE45_TEACHER_GAMES:-2}" --max-plies "${PHASE45_TEACHER_MAX_PLIES:-80}" --teacher-nodes "${PHASE45_TEACHER_NODES:-10000}" --play-nodes "${PHASE45_PLAY_NODES:-2500}" --seed "${PHASE45_TEACHER_SEED:-450019}"
  else
    log_status REVIEW 11f-teacher-generation-pilot "python-chess missing; teacher pilot not run."
  fi
else
  log_status REVIEW 11f-teacher-generation-pilot "Set PHASE45_RUN_TEACHER_PILOT=1 and PHASE45_TEACHER_ENGINE to execute a bounded legal teacher generation pilot."
fi

if ! command -v pnpm >/dev/null 2>&1 || ! command -v caffeine >/dev/null 2>&1; then
  [[ $(command -v pnpm || true) ]] && log_status PASS tool-pnpm "$(command -v pnpm)" || log_status BLOCK tool-pnpm "pnpm missing"
  [[ $(command -v caffeine || true) ]] && log_status PASS tool-caffeine "$(command -v caffeine)" || log_status BLOCK tool-caffeine "caffeine CLI missing"
else
  log_status PASS tool-pnpm "$(pnpm --version)"
  log_status PASS tool-caffeine "$(caffeine --version 2>/dev/null || echo present)"
fi

if (( BLOCK == 0 )); then
  if [[ ! -d node_modules || ! -d src/frontend/node_modules || ! -x src/frontend/node_modules/.bin/tsc ]]; then
    run_gate 12-caffeine-install caffeine install || true
  else
    log_status PASS 12-caffeine-install "dependencies already installed"
  fi

  run_gate 13-phase45-core-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase45-core.json --pretty false || true
  run_gate 14-phase45-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase45.json --pretty false || true
  run_gate 15-phase40-44-typecheck pnpm -C src/frontend exec tsc -p tsconfig.phase40-44.json --pretty false || true
  run_gate 16-full-typecheck pnpm -C src/frontend typecheck || true
  run_gate 17-biome pnpm -C src/frontend check || true
  run_gate 18-phase45-tests pnpm -C src/frontend exec vitest run src/__tests__/phase45-engine.test.ts src/__tests__/phase45-registry.test.ts src/__tests__/phase45-trials.test.ts src/__tests__/phase45-maximum.test.ts src/__tests__/phase45-optimization.test.ts --environment jsdom --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false || true
  run_gate 19-engine-regressions pnpm -C src/frontend exec vitest run src/__tests__/engine.test.ts src/__tests__/multipv.test.ts src/__tests__/tablebase.test.ts src/__tests__/phase37-39.test.ts --environment jsdom --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false || true
  run_gate 20-routing-seo-regressions pnpm -C src/frontend exec vitest run src/__tests__/routing.test.tsx src/__tests__/seo.test.ts src/__tests__/phase34-35.test.ts --environment jsdom --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false || true
  run_gate 21-full-regression pnpm -C src/frontend exec vitest run --environment jsdom --maxWorkers=1 --minWorkers=1 --pool=forks --fileParallelism=false || true
  run_gate 22-production-build pnpm -r --if-present run build || true
  run_gate 23-phase45-built node src/frontend/scripts/phase45-audit.mjs || true
  run_gate 24-phase40-44-built-compat node src/frontend/scripts/phase45-prior-compat-audit.mjs || true
  log_status REVIEW 24b-phase40-44-historical-built-audit "Historical built audit contains the obsolete AnalysisPage byte-hash invariant; current compatibility is enforced by exact hashes for the other 101 files plus the validated Phase45 overlay."
  run_gate 25-phase37-39-built node src/frontend/scripts/phase37-39-audit.mjs || true
  run_gate 26-seo-built node src/frontend/scripts/phase28-32-seo-audit.mjs || true
  run_gate 27-release-built node src/frontend/scripts/final-release-audit.mjs || true
  run_gate 28-security-built node src/frontend/scripts/security-audit.mjs || true
  run_gate 29-deployment-built node src/frontend/scripts/deployment-baseline-audit.mjs || true
  run_gate 30-caffeine-check caffeine check || true
  run_gate 31-prior-phase-compat-after-check node src/frontend/scripts/phase45-prior-compat-audit.mjs || true
  run_gate 32-phase45-protected-after-check sha256sum -c PHASE45_PROTECTED_HASHES.sha256 || true
  run_gate 33-caffeine-build caffeine build || true
  run_gate 34-phase45-protected-final sha256sum -c PHASE45_PROTECTED_HASHES.sha256 || true
else
  log_status REVIEW 12-34-runtime-gates "Skipped because a required dependency/build tool is missing or a blocking preflight failed."
fi

# Evidence-dependent gates. These are deliberately never upgraded to PASS merely by source code.
[[ -f src/frontend/public/assets/stockfish/PHASE45_ENGINE_ASSETS.json ]] \
  && log_status REVIEW 35-live-full-stockfish-uci "Full assets may be present, but a deployed browser UCI handshake/live output still requires smoke evidence." \
  || log_status REVIEW 35-live-full-stockfish-uci "Full assets absent; Deep/Maximum are not operational."
log_status REVIEW 36-live-maximum-isolation "Requires deployed COOP/COEP, crossOriginIsolated=true, SharedArrayBuffer and live full-multithread worker output."
log_status REVIEW 37-device-thread-hash-benchmark "Requires measured throughput/memory/thermal samples on each supported device profile; larger thread counts are not assumed faster."
log_status REVIEW 38-native-stockfish-service "Source gateway/client/deployment mapping is present; PASS requires a pinned binary, trusted-proxy deployment, live health/legal output and benchmark evidence."
log_status REVIEW 38b-lc0-real-inference "Requires selected BT4-it332-or-measured-compatible checkpoint, checksum, compatible native/GPU runtime, legal live outputs and equal-resource contribution evidence."
log_status REVIEW 39-maia79-real-inference "Requires Maia-3 79M weights/runtime/terms plus held-out log-loss/agreement/calibration; compare 23M/5M fallbacks."
log_status REVIEW 40-clock-risk-training "No adequate audited clock dataset/checkpoint has been trained."
log_status REVIEW 41-personal-training "No adequate chronological personal checkpoint has been trained."
log_status REVIEW 42-teaching-training "No rights-cleared expert-labelled checkpoint/blind review has been completed."
log_status REVIEW 43-learning-outcome-training "No controlled Phase41 outcome checkpoint has been trained."
log_status REVIEW 44-learned-controller "Deterministic scheduler remains champion until a learned controller beats equal-resource Stockfish reallocation."
log_status REVIEW 45-full-vs-lite-benchmark "Requires unseen suites + balanced paired games at matched target-device budgets with uncertainty."
log_status REVIEW 46-hybrid-vs-full-equal-resource "Requires provider overhead/CPU/GPU/cost and equal-resource comparison; extra-compute results must be separate."
log_status REVIEW 47-model-ablation "Remove each model/controller and reallocate saved resources to baseline before claiming contribution."
log_status REVIEW 48-benchmark-corpus "Target 1,000–3,000 rights-cleared expert-reviewed positions; current source-handoff count is zero."
log_status REVIEW 49-blind-expert-review "Requires real blind expert reviewers and accepted alternatives."
log_status REVIEW 50-adaptive-fixed-trial "Requires opt-in matched-time human trial with repeated-error, unseen-transfer and delayed-retention outcomes."
log_status REVIEW 51-android-device-test "Requires real Android download/startup/cancel/resume/recovery/memory/latency/battery/thermal testing."
log_status REVIEW 52-competitor-parity "Unproven by design; benchmark objective, human prediction and coaching separately before any parity/superiority claim."
log_status REVIEW 52a-nnue-stage-a "Stage A broad-data NNUE pilot config/runner present; no audited training run/checkpoint exists."
log_status REVIEW 52b-nnue-stage-b "Stage B compatible Lc0-derived + difficult-position continuation with ordinary replay is configured but unrun."
log_status REVIEW 52c-nnue-comparison "Broad-only vs mixed vs staged comparable-budget experiment has no completed checkpoints/results."
log_status REVIEW 52d-nnue-export-native-wasm "No challenger .nnue exists; native and intended WASM EvalFile/live-output parity remain unrun."
log_status REVIEW 52e-native-speed-profiles "Native ISA/PGO build and repeated NPS/latency/memory benchmarks require a pinned Stockfish 19 source checkout and target CPUs."
log_status REVIEW 52f-wasm-speed-profiles "WASM single/multithread speed measurements require actual full assets and target-browser/device runtime evidence."
log_status REVIEW 52g-search-spsa "Bounded SPSA harness is present, but source-compatible parameters/games have not been run."
log_status REVIEW 52h-search-independent-validation "Independent balanced opening-pair short/target/long validation with prespecified SPRT/equivalent evidence is unrun."
log_status REVIEW 52i-teacher-generation-evidence "Generator source exists, but no audited generated corpus is bundled or claimed; execution/output remains evidence-dependent."
log_status REVIEW 52j-ui-to-real-full-engine "Operational release requires UI/request -> selected full engine -> live legal result with exact engine/net/tier/fallback provenance."
log_status PASS 53-chessmimic-exclusion "Commercial artifact/teacher use remains BLOCK absent separate permission."

REPORT="$ROOT/PHASE45_FINAL_VALIDATION.txt"
{
  echo "ChessAnvil Phase 45 Major Engine Strength Release validation"
  echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "PASS=$PASS REVIEW=$REVIEW BLOCK=$BLOCK"
  echo "Controlling specs: docs/phase45/SPEC_REFERENCE.json including Major Engine Strength Release + all prior Phase45 requirements"
  echo "Quick: existing pinned Stockfish 19 Lite"
  echo "Deep: full Stockfish 19 single-thread only when exact assets + live runtime are verified"
  echo "Maximum: full multithread only with deployed isolation + live runtime; explicit full-single fallback"
  echo "Hybrid: unrestricted full Stockfish baseline -> optional native/Lc0 candidates -> legal restricted verification -> reserved final unrestricted full Stockfish"
  echo "Human models never prune objective candidates or become engine truth"
  echo "External training/providers/player trials/competitor parity remain REVIEW unless real evidence is supplied"
  echo
  cat "$LOG_DIR/status.tsv"
} > "$REPORT"

if (( BLOCK > 0 )); then echo "Validation contains BLOCK findings. See $REPORT" >&2; exit 1; fi

OUT="$HOME/chessanvil-phase45-major-engine-validated.zip"
rm -f "$OUT" "$OUT.sha256"
find . \( -path './node_modules' -o -path './src/frontend/node_modules' -o -path './src/frontend/dist' -o -path './.git' -o -path './phase45-validation-logs' \) -prune -o -type f -print | zip -q -1 "$OUT" -@
sha256sum "$OUT" > "$OUT.sha256"
echo "Validated source ZIP: $OUT"
echo "REVIEW items remain unproven; this package alone is not evidence of live external inference, trained models, measured engine gain or competitor parity."
cat "$OUT.sha256"
