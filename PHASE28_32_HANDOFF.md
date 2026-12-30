# ChessAnvil Phase 28–32 SEO moat handoff

Built additively on the Phase 23–27 product-moat source state. Existing private/product systems are retained.

## Phase 28 — Pawn Structure Encyclopedia
- New `/pawn-structures` hub plus 12 distinct structure guides.
- Each guide covers recognition, plans for both sides, thematic breaks, piece placement, common mistakes and a training question.
- Internal links connect structure study to analysis and learning surfaces.

## Phase 29 — Tactical Motif Expansion
- Existing tactics architecture extended rather than duplicated.
- Added discovered check, windmill, desperado, trapped piece, underpromotion, perpetual check, stalemate tricks and exchange sacrifice.
- Existing recognition/why-it-works/defense format retained.

## Phase 30 — Endgame Encyclopedia
- Added 10 concept pages under `/endgames/concepts/*`.
- Includes distant opposition, triangulation, zugzwang, Vancura, rook-behind-passer, king cut-off, outside/connected passers, wrong-coloured bishop rook pawn and opposite-coloured bishops.
- Existing interactive endgame trainer remains untouched.

## Phase 31 — Interactive Tools + Datasets
- Added deterministic public tools: pawn-structure identifier, endgame-type identifier, position-complexity estimator, Position DNA inspector and passed-pawn analyzer.
- Added versioned CSV/JSON datasets for pawn structures, tactical motifs and endgame concepts alongside the existing opening dataset.
- No external API or AI dependency.

## Phase 32 — Research + Internal Linking + SEO consolidation
- New `/research` hub with six transparent methodology/research notes.
- Resources, Learn and footer link architecture now surfaces the new topical clusters.
- Build-time prerender manifest expanded additively from 197 to 240 public URLs.
- Sitemap architecture expanded from 8 to 10 child sitemaps (`structures` and `research` added).
- Private `/training`, account and repertoire surfaces remain excluded.

## Guardrails
- Caffeine/ICP project files, backend stable state and Phase 13–27 product modules remain unchanged.
- Existing URLs are retained; new SEO URLs are additive.
- True 404/private noindex behavior remains in the prerenderer.
- Canonical origin remains `https://chessanvil.com`.
- No AI/LLM, WebSocket, XHR or new external API dependency.
- Full UserLAnd dependency/Caffeine validation is required before deployment.
