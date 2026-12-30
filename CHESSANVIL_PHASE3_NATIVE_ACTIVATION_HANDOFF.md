# ChessAnvil Phase 3 — Native Activation + Immediate First Successful Drill

## Scope

This phase extends the cumulative Phase 2 package. It does not rebuild or replace Phase 45 engine work, Phase 48 corpus/storage architecture, multilingual SEO routing, legacy URLs, backend state, Internet Identity/RBAC, entitlements, or the restored `.old` stable baseline.

The phase addresses the audit's P1 activation findings: one resolved UI locale must follow a visitor into the shared Play/Analyze/Train workflows; a fresh user must be able to complete a useful drill before supplying a PGN/account/corpus; and the heavy training diagnostics must not be eagerly computed just because `/training` was opened.

## Implemented

### 1. One reactive product locale

- Added URL/query + persisted product-locale resolution in `src/frontend/src/i18n/product-ui.ts`.
- Localized discovery paths still win when present.
- Shared product routes use `?lang=<locale>` plus the locally persisted preference; canonical SEO route policy is not multiplied.
- `LanguageSwitcher` now operates inside shared product routes.
- Header, mobile navigation and footer use the same resolved locale as Play, Analyze and Train.
- Core chess controls (`ColorSelector`, `DifficultySelector`, `GameControls`, `GameStatusBar`, `GameOverPanel`) consume the reactive product UI rather than a non-reactive snapshot.

### 2. Native core activation surfaces

- Expanded registry-backed core copy for English, French, Russian and Simplified Chinese.
- Training daily-plan, empty/starter, import and trainer feedback states are locale-aware.
- Core analysis result labels, save/retry actions and non-English result explanations/evidence use native registry copy instead of emitting English fallback prose.
- Core Play status, engine proof, opening/repertoire and board-help labels use the same locale.
- Added localized recurring-mistake pattern labels.
- Advanced/specialist panels are preserved; this phase does not claim every historical deep diagnostic panel is fully translated.

### 3. Immediate first useful drill

A fresh training page now exposes a starter mate-in-one before import or advanced diagnostics:

- FEN: `6k1/6pp/7Q/8/8/2B5/6PP/6K1 w - - 0 1`
- solution: `h6g7`
- independently executed through ChessAnvil's deterministic `game-controller.ts` during validation;
- the move is legal and the resulting state is checkmate, White wins.

The starter requires no account, PGN or external corpus. Successful completion then hands the user to either their own game analysis or a new local game.

### 4. Lazy advanced training workspace

The heavy Meta-Coach, digital-twin, competitive-intelligence, research, mastery and related diagnostic builders were moved into `AdvancedTrainingWorkspace.tsx`, loaded with `React.lazy` only when the advanced disclosure is opened. Core training, the starter drill and game import remain available first.

The advanced capabilities were not deleted or weakened; they were moved out of the initial `/training` execution path.

## Validation in this environment

PASS:

- Phase 3 native-activation audit: 241 checks / 4 published locales / 0 failures.
- Starter-drill deterministic rule execution: `h6g7` legal, result checkmate, White wins.
- TypeScript 5.8.3 parser/transpile scan: 361 implementation `.ts/.tsx` files, 0 syntax errors.
- Phase 1 release-integrity audit.
- Phase 2 localized-output source audit.
- Phase 47 multilingual source audit.
- SEO/activation/retention repair regression audit.
- Deployment stable-baseline audit.
- Security source audit.
- Final-release source audit.
- Phase 48H architecture audit; bulk corpus remains external.
- Stockfish 19 Lite asset integrity.

REVIEW here:

- dependency-backed full TypeScript project check;
- Biome;
- complete Vitest suite;
- official Vite production build and final emitted-output audits;
- Caffeine `check --fix` / `preview --build`;
- deployed browser/mobile behavior.

Those require the normal project dependency/Caffeine environment and are deliberately not represented as PASS here.

## UserLAnd

Run:

```bash
chmod +x CHESSANVIL_PHASE3_NATIVE_ACTIVATION_VALIDATE_USERLAND.sh
./CHESSANVIL_PHASE3_NATIVE_ACTIVATION_VALIDATE_USERLAND.sh
```

A REVIEW result means a required external tool/dependency-backed gate was unavailable; a BLOCK means an executed required gate failed.
