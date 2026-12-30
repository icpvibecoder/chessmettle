# ChessAnvil Phase 48E — Puzzle + Engine-Evaluation Corpus

Phase 48E adds **independent external evidence layers**. It does not replace Stockfish 19/WASM, official NNUE, Phase 45 orchestration, or any user/SEO system.

## Source classes

- Lichess puzzles: CC0 source class (`lichess_db_puzzle.csv.zst`).
- Lichess evaluations: CC0 source class (`lichess_db_eval.jsonl.zst`).
- Bulk files and generated SQLite/shards must live outside this repository/CaffeineAI ZIP.

## Puzzle build

```bash
mkdir -p ~/chessanvil-corpus/phase48e
zstd -t /path/to/lichess_db_puzzle.csv.zst
node training/phase48e/build-puzzles.mjs \
  --input /path/to/lichess_db_puzzle.csv.zst \
  --output ~/chessanvil-corpus/phase48e/puzzles \
  --config /path/to/phase48e-production-config.json
```

The builder replays every source move with ChessAnvil's rules engine, applies the Lichess opponent pre-move, rejects illegal solutions, and verifies mate-tagged solutions end in checkmate.

## Evaluation build

Production evaluation ingestion requires a Phase 48D position-frequency file so useful/frequent positions are prioritized. It refuses blind production ingestion when that evidence is absent.

```bash
node training/phase48e/build-evaluations.mjs \
  --input /path/to/lichess_db_eval.jsonl.zst \
  --output ~/chessanvil-corpus/phase48e/evaluations \
  --config /path/to/phase48e-production-config.json
```

## Evidence authority

1. local runtime cache
2. Phase 48E precomputed corpus evidence
3. Stockfish 19/WASM fresh search when freshness is required
4. deeper live Stockfish search when explicitly requested

A successful fresh live search always outranks a precomputed corpus record. Corpus fallback exposes engine, version, depth, nodes and provenance.
