# ChessAnvil Phase 6E Release Checklist

A release is BLOCKED unless every item passes:

1. Protected-file SHA-256 verification before validation.
2. Phase 6E source audit.
3. Dependency installation through Caffeine when needed.
4. TypeScript check.
5. Biome check.
6. Complete Vitest regression suite.
7. Production build, including prerender/security/baseline/performance gates.
8. Phase 6E emitted-release audit.
9. `caffeine check --fix`.
10. Protected-file SHA-256 verification after Caffeine check.
11. Regression suite repeated.
12. Production build repeated.
13. Release audit repeated.
14. Full `caffeine build`.
15. Final protected-file SHA-256 verification.
16. Final emitted-release audit.
17. Validated ZIP + SHA-256 generated.

The deployed draft must subsequently be smoke-tested for Play/Computer, Analysis handoff, openings, 404 behavior and mobile navigation before live promotion.
