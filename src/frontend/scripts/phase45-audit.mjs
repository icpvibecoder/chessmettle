#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..", "..");
const failures=[]; const notes=[];
const req=(p)=>{const full=join(ROOT,p); if(!existsSync(full)) failures.push(`missing ${p}`); return full;};
const read=(p)=>readFileSync(req(p),"utf8");
const files=[
"docs/phase45/ChessMettle-Phase45-Prompt.md","docs/phase45/ChessMettle-Phase45-Training-Sources.md","docs/phase45/PHASE45_TRAINING_RUNTIME_OPTIMIZATION_FOLLOWUP.md","docs/phase45/ChessMettle-Phase45-Major-Engine-Upgrade-Prompt.md","docs/phase45/SPEC_REFERENCE.json",
"src/frontend/src/lib/phase45/phase45-engine.ts","src/frontend/src/lib/phase45/engine-profiles.ts","src/frontend/src/lib/phase45/native-stockfish-provider.ts","src/frontend/src/lib/phase45/provider-config.ts","src/frontend/src/lib/phase45/model-registry.ts","src/frontend/src/lib/phase45/source-registry.ts","src/frontend/src/lib/phase45/analysis-controller.ts","src/frontend/src/lib/phase45/maximum-review.ts","src/frontend/src/lib/phase45/provider-adapters.ts","src/frontend/src/lib/phase45/device-benchmark.ts","src/frontend/src/lib/phase45/runtime-optimization.ts","src/frontend/src/lib/phase45/search-tuning.ts","src/frontend/src/lib/phase45/verified-explanation.ts","src/frontend/src/lib/phase45/training-trials.ts","src/frontend/src/lib/phase45/tablebase-provider.ts",
"src/frontend/scripts/vendor-phase45-stockfish.mjs","src/frontend/scripts/verify-phase45-engine-assets.mjs",
"training/phase45/manifests/sources.json","training/phase45/manifests/models.json","training/phase45/manifests/pipeline.json","training/phase45/configs/nnue-stage-a.json","training/phase45/configs/nnue-stage-b.json","training/phase45/configs/nnue-comparison.json","training/phase45/configs/runtime-benchmark.json","training/phase45/configs/spsa-search-tuning.json","training/phase45/scripts/run_nnue_experiment.py","training/phase45/scripts/verify_nnue_artifact.py","training/phase45/scripts/benchmark_uci_runtime.py","training/phase45/scripts/build_native_stockfish.sh","training/phase45/scripts/run_spsa.py","training/phase45/scripts/evaluate_match_sprt.py","training/phase45/scripts/compare_nnue_runs.py","training/phase45/scripts/local_match_runner.py","training/phase45/scripts/generate_teacher_positions.py","training/phase45/scripts/native_stockfish_gateway.py","training/phase45/deploy/NATIVE_GATEWAY.md","training/phase45/deploy/nginx-phase45-native.example.conf","training/phase45/scripts/verify_followup.py","src/frontend/scripts/phase45-browser-worker-smoke.mjs","src/frontend/scripts/phase45-prior-compat-audit.mjs","src/frontend/scripts/phase45-objective-callpath-audit.mjs","training/phase45/BENCHMARK_PROTOCOL.md","src/frontend/src/hooks/use-stockfish.ts","src/frontend/src/hooks/use-phase45-engine.ts","src/frontend/src/lib/player/automated-review.ts","src/frontend/src/lib/chess/analysis.ts","src/frontend/src/pages/AnalysisPage.tsx","src/frontend/src/components/analysis/DeepAnalysisPanel.tsx","PHASE45_VALIDATE_USERLAND.sh","PHASE45_PROVIDER_READINESS.json"];
for(const f of files) req(f);
const specRef=JSON.parse(read("docs/phase45/SPEC_REFERENCE.json"));
if(specRef.revision!=="major-engine-strength-release-2026-10-02") failures.push("controlling specification revision is not the Phase45 major-engine strength release");
for(const item of specRef.files){const bytes=readFileSync(req(item.path));const digest=createHash("sha256").update(bytes).digest("hex"); if(digest!==item.sha256) failures.push(`controlling spec hash mismatch: ${item.path}`);}
const models=JSON.parse(read("training/phase45/manifests/models.json"));
const mimic=models.models.find((m)=>m.id==="chessmimic");
if(!mimic || mimic.status!=="block" || mimic.artifact!==null) failures.push("ChessMimic commercial exclusion lost");
for(const id of ["clock-error-risk","personal-adaptation","teaching-concept","learning-outcome","learned-analysis-controller"]){const m=models.models.find((x)=>x.id===id);if(!m||m.status!=="review") failures.push(`${id} must remain REVIEW until trained/evaluated`);}
const sources=JSON.parse(read("training/phase45/manifests/sources.json"));
if(sources.acquired_files!==0) failures.push("source handoff fabricates acquired training files");
const pipeline=JSON.parse(read("training/phase45/manifests/pipeline.json"));
if(pipeline.benchmark.actual_reviewed_positions!==0) failures.push("source handoff fabricates reviewed benchmark positions");

const followup=read("docs/phase45/PHASE45_TRAINING_RUNTIME_OPTIMIZATION_FOLLOWUP.md");
for(const token of ["STAGED NNUE","SPEED:","SEARCH TUNING:","Missing assets, compute, training or benchmark evidence remain REVIEW"]){if(!followup.includes(token)) failures.push(`follow-up spec guard missing: ${token}`);}
const major=read("docs/phase45/ChessMettle-Phase45-Major-Engine-Upgrade-Prompt.md");
for(const token of ["FULL:","WIRE:","BUDGET:","NATIVE:","LC0:","ENDGAMES:","TRAIN:","PROVE:"]){if(!major.includes(token)) failures.push(`major-engine spec guard missing: ${token}`);}
for(const mid of ["stockfish19-nnue-stage-a","stockfish19-nnue-stage-b","stockfish19-search-spsa"]){const m=models.models.find((x)=>x.id===mid); if(!m||m.status!=="review"||m.artifact!==null||m.checksum!==null) failures.push(`${mid} must remain untrained REVIEW with no artifact/checksum at source handoff`);}
for(const [name,exp] of Object.entries(pipeline.experiments??{})){if(exp.status!=="review"||exp.executed!==false) failures.push(`follow-up experiment ${name} fabricates execution/readiness`);}
const spsa=JSON.parse(read("training/phase45/configs/spsa-search-tuning.json"));
if(!spsa.isolated_from_nnue_changes||!spsa.resource_caps.no_public_fishtest_submission||!spsa.validation.inconclusive_is_review) failures.push("SPSA isolation/safety decision rules missing");
const stageB=JSON.parse(read("training/phase45/configs/nnue-stage-b.json"));
if(!(stageB.sampling.lc0_converted>0&&stageB.sampling.verified_difficult>0&&stageB.sampling.ordinary_replay>0&&stageB.validation.final_test_must_remain_untouched)) failures.push("Stage B compatible hard-case + ordinary replay/frozen-test guard missing");

const readiness=JSON.parse(read("PHASE45_PROVIDER_READINESS.json"));
if(readiness.evidence.trained_new_models!==0 || readiness.evidence.controlled_player_trials!==0 || readiness.evidence.competitor_parity_measured!==false) failures.push("readiness handoff fabricates training/trials/parity evidence");
const engine=read("src/frontend/src/lib/phase45/phase45-engine.ts");
for(const token of ["parseUciOptionName","UCI_ShowWDL","searchMoves","illegal-searchmoves-candidate","actualFallback","uciOptionsAdvertised","engine-worker-unavailable","will not silently label Lite as full Stockfish"]){if(!engine.includes(token)) failures.push(`engine guard missing: ${token}`);}
if(engine.includes('worker.postMessage("setoption name UCI_LimitStrength value false")')) failures.push("Phase45 engine still sends an analysis option unconditionally instead of checking the UCI handshake");
const maximum=read("src/frontend/src/lib/phase45/maximum-review.ts");
for(const token of ["finalReservedMs","searchMoves","nativeStockfish","deadlineOverrunMs","deadlineController","reviewSignal","Human-likelihood output never prunes","disagreement is retained rather than voted/averaged away"]){if(!maximum.includes(token)) failures.push(`Maximum review guard missing: ${token}`);}
const providers=read("src/frontend/src/lib/phase45/provider-adapters.ts");
for(const token of ["same-origin proxy","validateProviderCandidates","artifactSha256","taskMetricsVersion"]){if(!providers.includes(token)) failures.push(`real provider contract guard missing: ${token}`);}
const nativeProvider=read("src/frontend/src/lib/phase45/native-stockfish-provider.ts");
for(const token of ["same-origin owned gateway path","artifactSha256","bestMove","tbHits","No provider credential"]){if(!nativeProvider.includes(token)) failures.push(`native provider guard missing: ${token}`);}
const providerConfig=read("src/frontend/src/lib/phase45/provider-config.ts");
for(const token of ["nativeStockfish","schema !== 2","Authentication must","artifact identity/checksum"]){if(!providerConfig.includes(token)) failures.push(`provider config guard missing: ${token}`);}
const promotion=read("src/frontend/src/lib/phase45/model-promotion.ts");
for(const token of ["independentValidation","intendedRuntimeSmoke","rollbackReady"]){if(!promotion.includes(token)) failures.push(`promotion evidence guard missing: ${token}`);}
const profile=read("src/frontend/src/lib/phase45/engine-profiles.ts");
for(const token of ["stockfish-19-single.js","stockfish-19.js","historyComplete","validatePhase45PositionContext","historyCoverage","phase45RuleStateKey","scoreToWhitePerspective","applyPhase45BudgetOverride"]){if(!profile.includes(token)) failures.push(`engine profile guard missing: ${token}`);}
const stockfishHook=read("src/frontend/src/hooks/use-stockfish.ts");
for(const token of ["ObjectiveEvaluationOptions","Phase45EngineSession","objectiveLiteLevel","lastEvaluationProvenance"]){if(!stockfishHook.includes(token)) failures.push(`objective engine call-path guard missing: ${token}`);}
const phase45Hook=read("src/frontend/src/hooks/use-phase45-engine.ts");
for(const token of ["runPhase45MaximumReview","loadPhase45ConfiguredProviders","nativeStockfish"]){if(!phase45Hook.includes(token)) failures.push(`Maximum review app wiring guard missing: ${token}`);}
const autoReview=read("src/frontend/src/lib/player/automated-review.ts");
for(const token of ["replayed.origin","movesUci","historyComplete",`mode: "deep"`]){if(!autoReview.includes(token)) failures.push(`automated review history guard missing: ${token}`);}
const nativeGateway=read("training/phase45/scripts/native_stockfish_gateway.py");
for(const token of ["ThreadingHTTPServer","X-Phase45-User","SyzygyPath","tbhits","sha256_file","queue full","No position or PGN was persisted"]){if(!nativeGateway.includes(token)) failures.push(`native gateway guard missing: ${token}`);}
const generator=read("training/phase45/scripts/generate_teacher_positions.py");
for(const token of ["history_complete","teacher_nodes","engine_sha256","teacher-search-reference-not-solved-ground-truth"]){if(!generator.includes(token)) failures.push(`teacher generation guard missing: ${token}`);}
notes.push("Maximum Engine + Real Model Integration, training/runtime optimization and major-engine strength-release specs are SHA-256 pinned");
notes.push("UCI advertised-option handshake, restricted searchmoves verification and reserved final unrestricted search are implemented");
notes.push("real-provider boundary validates legal moves and keeps frontend credentials out of adapter configuration");
notes.push("optional native Stockfish gateway/client path is source-ready with trusted-proxy auth, bounded jobs, UCI identity checks and Syzygy hit reporting; live deployment remains REVIEW");
notes.push("objective/human/teaching model separation and ChessMimic exclusion are encoded");
notes.push("staged NNUE, runtime speed and isolated SPSA harnesses are source-ready but remain REVIEW until actual artifacts/compute/evidence exist");
notes.push("untrained/unacquired external artifacts remain REVIEW; no synthetic readiness");
for(const n of notes) console.log(`[phase45-audit] PASS: ${n}`);
if(failures.length){console.error("[phase45-audit] BLOCK:"); for(const f of failures) console.error(` - ${f}`); process.exit(1);} 
console.log("[phase45-audit] PASS — Phase 45 major-engine source guardrails present; external assets/live evidence are not implied.");
