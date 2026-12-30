# Vendored Stockfish runtime

ChessMettle Phase 6A uses the pinned **Stockfish.js 19 lite single-threaded**
browser build. The engine is intentionally loaded from this same-origin folder;
production code does not fetch or execute a CDN script.

Required generated/vendor files:

- `stockfish-19-lite-single.js`
- `stockfish-19-lite-single.wasm`
- `Copying.txt`
- `VENDOR_MANIFEST.json`

From the repository root, run:

```bash
pnpm vendor:stockfish
pnpm verify:stockfish
```

`vendor:stockfish` downloads the exact v19.0.0 release assets into this folder,
checks basic file signatures/sizes, and records SHA-256 hashes in
`VENDOR_MANIFEST.json`. `verify:stockfish` re-hashes the local assets before a
production build. Runtime loading remains local/offline after vendoring.

Upstream: https://github.com/nmrugg/stockfish.js
License: GPL-3.0 (the vendoring command stores upstream `Copying.txt` here).
