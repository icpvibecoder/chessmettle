# ChessAnvil Phase 6D Handoff

## Scope
Phase 6D hardens production delivery, privacy/auth boundaries and deployment compatibility on top of 6B/6C. Backend state and migrations remain untouched.

## Implemented
- Production JavaScript/CSS minification enabled with an ES2020 target; source maps remain disabled.
- Build-time performance budget fails on oversized application JavaScript/CSS or emitted source maps and writes a machine-readable report.
- Build-time deployment-baseline audit requires the real `.old/src/backend/dist/backend.most`, preserves `check-limit=1`, and rejects custom backend `await` or pre-upgrade hooks without dedicated review.
- Existing injection/credential/authorization security audit remains mandatory.
- Cloud snapshot tests cover allowlisted keys, size ceilings, restore boundaries and atomic rollback on failed storage writes.
- Internet Identity remains the only account authentication path; no password database or browser-supplied Principal ownership path is introduced.

## Guardrails
- No backend source, type, migration, stable baseline or protected Caffeine manifest changed.
- No dependency added.
- No CDN executable code.
- Stockfish remains same-origin and version-pinned.
