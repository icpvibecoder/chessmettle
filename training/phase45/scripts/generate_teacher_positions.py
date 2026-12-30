#!/usr/bin/env python3
"""Bounded legal teacher/self-play position generator for Phase 45.

Requires a pinned UCI engine supplied by the operator. Generates only legal
standard-chess positions, records the exact move history and teacher settings,
and never labels a longer search as infallible ground truth. Output is JSONL for
subsequent audit/conversion; it is not directly a Stockfish NNUE binpack.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import random
import time
from pathlib import Path

import chess
import chess.engine


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def score_payload(score: chess.engine.PovScore, turn: chess.Color) -> dict:
    pov = score.pov(turn)
    mate = pov.mate()
    cp = pov.score(mate_score=100000)
    return {
        "perspective": "side-to-move",
        "cp": cp if mate is None else None,
        "mate": mate,
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--games", type=int, default=4)
    ap.add_argument("--max-plies", type=int, default=120)
    ap.add_argument("--teacher-nodes", type=int, default=20000)
    ap.add_argument("--play-nodes", type=int, default=5000)
    ap.add_argument("--sample-every", type=int, default=2)
    ap.add_argument("--opening-random-plies", type=int, default=6)
    ap.add_argument("--seed", type=int, default=450019)
    args = ap.parse_args()

    games = max(1, min(100, args.games))
    max_plies = max(4, min(400, args.max_plies))
    teacher_nodes = max(100, min(10_000_000, args.teacher_nodes))
    play_nodes = max(100, min(10_000_000, args.play_nodes))
    sample_every = max(1, min(20, args.sample_every))
    random_plies = max(0, min(20, args.opening_random_plies))
    rng = random.Random(args.seed)

    engine_path = Path(args.engine).resolve()
    if not engine_path.is_file():
        raise SystemExit(f"engine not found: {engine_path}")
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)

    engine = chess.engine.SimpleEngine.popen_uci(str(engine_path))
    try:
        identity = dict(engine.id)
        options = sorted(engine.options)
        eval_file = None
        if "EvalFile" in engine.options:
            eval_file = engine.options["EvalFile"].default
        header = {
            "schema": 1,
            "type": "phase45-teacher-generation-metadata",
            "created_unix": int(time.time()),
            "engine_path": str(engine_path),
            "engine_sha256": sha256_file(engine_path),
            "engine_id": identity,
            "uci_options": options,
            "eval_file_default": eval_file,
            "seed": args.seed,
            "games": games,
            "max_plies": max_plies,
            "teacher_nodes": teacher_nodes,
            "play_nodes": play_nodes,
            "sample_every": sample_every,
            "opening_random_plies": random_plies,
            "label_quality": "teacher-search-reference-not-solved-ground-truth",
        }
        with output.open("w", encoding="utf-8") as out:
            out.write(json.dumps(header, sort_keys=True) + "\n")
            records = 0
            for game_index in range(games):
                board = chess.Board()
                history: list[str] = []
                for ply in range(max_plies):
                    if board.is_game_over(claim_draw=True):
                        break

                    if ply < random_plies:
                        legal = list(board.legal_moves)
                        # Legal randomized opening diversification; deterministic
                        # under the recorded seed. Not used as a teacher label.
                        move = rng.choice(legal)
                    else:
                        play = engine.play(
                            board,
                            chess.engine.Limit(nodes=play_nodes),
                        )
                        move = play.move

                    if ply % sample_every == 0:
                        info = engine.analyse(
                            board,
                            chess.engine.Limit(nodes=teacher_nodes),
                            multipv=1,
                        )
                        if isinstance(info, list):
                            info = info[0]
                        pv = [m.uci() for m in info.get("pv", [])[:16]]
                        record = {
                            "schema": 1,
                            "type": "objective_teacher_position",
                            "game_id": f"generated-{args.seed}-{game_index}",
                            "ply": ply,
                            "fen": board.fen(),
                            "origin": "startpos",
                            "moves_uci": list(history),
                            "history_complete": True,
                            "teacher": {
                                "engine_sha256": header["engine_sha256"],
                                "engine_id": identity,
                                "eval_file_default": eval_file,
                                "nodes": teacher_nodes,
                                "score": score_payload(info["score"], board.turn),
                                "pv": pv,
                            },
                            "source": "phase45-bounded-local-generation",
                            "rights": "generated locally from operator-provided GPL-compatible engine; verify downstream dataset obligations before redistribution",
                        }
                        out.write(json.dumps(record, sort_keys=True) + "\n")
                        records += 1

                    if move not in board.legal_moves:
                        raise RuntimeError("engine/random generator produced illegal move")
                    history.append(move.uci())
                    board.push(move)
        report = {
            "output": str(output),
            "records": records,
            "sha256": sha256_file(output),
            "status": "generated",
            "note": "Teacher labels are bounded search references, not solved ground truth.",
        }
        print(json.dumps(report, sort_keys=True))
    finally:
        engine.quit()


if __name__ == "__main__":
    main()
