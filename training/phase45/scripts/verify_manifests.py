#!/usr/bin/env python3
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sources = json.loads((ROOT / "manifests/sources.json").read_text())
models = json.loads((ROOT / "manifests/models.json").read_text())
pipeline = json.loads((ROOT / "manifests/pipeline.json").read_text())
assert sources["phase"] == models["phase"] == pipeline["phase"] == 45
assert sources["acquired_files"] == 0, "Source handoff must not fabricate acquired files."
assert sources.get("spec_revision") == models.get("spec_revision") == pipeline.get("spec_revision") == "major-engine-strength-release-2026-10-02"
mimic = next(m for m in models["models"] if m["id"] == "chessmimic")
assert mimic["status"] == "block" and mimic["artifact"] is None
for source in sources["sources"]:
    if source["state"] == "reference_only":
        assert source["checksum"] is None, f"Reference-only source unexpectedly claims checksum: {source['id']}"
assert pipeline["benchmark"]["actual_reviewed_positions"] == 0
for experiment in pipeline.get("experiments", {}).values():
    assert experiment["status"] == "review" and experiment["executed"] is False, "Unrun follow-up experiment cannot be PASS."
for mid in ["stockfish19-nnue-stage-a", "stockfish19-nnue-stage-b", "stockfish19-search-spsa"]:
    model = next(m for m in models["models"] if m["id"] == mid)
    assert model["status"] == "review" and model["artifact"] is None and model["checksum"] is None
print("PASS: Phase45 manifests preserve source/training/readiness honesty through the major-engine strength release.")
