# ChessMettle Design Brief

## Brand

**ChessMettle** — **Strategic. Resilient. Precise.**

ChessMettle should look like a mature global software company rather than a themed workshop. The identity combines strategic chess intelligence with resilience and precision. The generated blue/steel knight is the primary visual mark. It must remain original and must not imitate Chess.com, Lichess, or another chess brand.

## Visual direction

Premium corporate technology with a restrained metallic character: confident geometry, generous whitespace, strong information hierarchy, crisp borders, disciplined motion, and data-rich interfaces that keep the chessboard dominant. Decorative treatments support the product; they never compete with the task.

## Core assets

- Primary lockup: `/assets/brand/chessmettle-primary-lockup.png`
- Dark-surface lockup: `/assets/brand/chessmettle-primary-lockup-dark.png`
- Standalone mark: `/assets/brand/chessmettle-mark.png`
- PWA/app icons: `/assets/generated/chessmettle-logo.dim_*x*.png`
- Social card: `/assets/generated/chessmettle-og.dim_1200x630.jpg`
- Brand reference board: `/assets/brand/chessmettle-brand-identity-board.jpg`

Use the standalone mark in compact navigation, favicon/app-icon contexts, and small square placements. Use a full lockup on larger brand surfaces where the wordmark is legible. Textual `ChessMettle` remains acceptable for accessibility-first controls and very small layouts.

## Color system

| Token | Hex | Role |
| --- | --- | --- |
| Midnight Charcoal | `#0B0F14` | deepest backgrounds / high contrast |
| Graphite | `#1E293B` | secondary surfaces and UI |
| Steel | `#6B7280` | borders, muted information |
| Electric Blue | `#0078FF` | primary brand / primary actions |
| Cyan | `#00D2FF` | highlights, gradients, active intelligence |
| Light Gray | `#F3F6FA` | light surfaces |
| White | `#FFFFFF` | clean space / maximum contrast |

Destructive and success semantics remain functional colors; never recolor them merely to match branding. Board-square colors may remain stable for chess recognition and accessibility.

## Typography

Use the existing local/system font stack; do not add a remote font dependency solely for the rebrand. Prefer a modern sans-serif hierarchy with strong semibold/bold headings and clear body text. Chess notation, FEN, engine values and technical move evidence may retain the established monospace treatment.

## Component language

- Buttons: crisp, high-contrast, compact radii; Electric Blue for primary actions.
- Cards: restrained graphite/steel surfaces with subtle depth rather than the old orange foundry treatment.
- Badges: small, information-first; cyan/blue for active intelligence and neutral steel for secondary metadata.
- Navigation: logo/mark should be visible without consuming the first mobile viewport.
- Analysis/training: board and next action stay visually ahead of brand decoration.

Legacy CSS utility names such as `text-forge` may remain temporarily as implementation aliases if changing them creates regression risk, but their rendered appearance must follow the ChessMettle palette and no player-facing copy should describe the product as a forge/foundry.

## Motion and accessibility

Motion is restrained and functional. Respect `prefers-reduced-motion`. Maintain clear `:focus-visible` treatment, keyboard navigation, mobile task-bar clearance, equal chessboard geometry, and target-size requirements established by Repair R2.

## Brand continuity and migration

The public-facing name is ChessMettle, but the rebrand does **not** rename legacy localStorage keys, existing public URLs, backend/state identifiers, or the current canonical origin. Those compatibility identifiers remain until separately migrated and validated. Do not change Internet Identity derivation behavior as part of a cosmetic/name migration.

## Signature detail

The ChessMettle knight mark and a subtle angular strategy motif provide visual distinction. Use them sparingly: the premium impression should come from precision and consistency, not from saturating every panel with branding.


## Phase 9C/9D analysis design
The Engine Lab now presents objective engine evidence, human/practical pressure and private player-risk evidence as separate concepts. Practical scores must never visually masquerade as Stockfish evaluation. Device-tier and local-provider evidence are shown to make resource adaptation transparent. No new Phase 9 route is introduced.

## Phase 9E/9F engine direction

The Engine Lab now separates objective local Stockfish output from two additional deterministic layers: Phase 9E search-strength evidence (convergence, root/mate verification, dynamic MultiPV and confidence) and Phase 9F chess-understanding evidence derived from board geometry and verified engine lines. These layers do not call an LLM or external analysis API and do not replace objective engine rankings.

## Phase 13–16 local chess intelligence

The next moat layer remains deterministic and local-first. Phase 13–14 connects private review evidence into a personal chess graph and expands structural board understanding. Phase 15–16 adds a Why Not? move laboratory plus conversion/defense diagnostics. These features reuse the existing local Stockfish and local review/training state; they add no AI, external API, WebSocket, public SEO route, or backend-state dependency.
