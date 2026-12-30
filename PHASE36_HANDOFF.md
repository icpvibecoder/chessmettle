# ChessAnvil — Phase 36 Handoff

## Status

Phase 36 source integration is complete on top of the Phase 34–35 source-ready build.

This is a source-ready handoff, **not yet a production PASS**. Run `PHASE36_VALIDATE_USERLAND.sh` in UserLAnd before deployment.

## Phase 36 — Brand + Landing Page + Launch Entitlements

### Launch entitlement model

| Policy | FREE | PREMIUM_COMING_SOON |
|---|---|---|
| Current Phase 1–35 features | All accessible | All accessible |
| Ads | Eligible when provider is explicitly enabled | Never |
| Ad provider during entitlement resolution | Anonymous Free only; authenticated users fail closed until entitlement resolves | Never |
| Billing | Disabled | Disabled |
| Purchasable | No | No |
| Price | $0 | Coming Soon |
| Promotion status | Launch access | Launch access / Coming Soon |
| Auto-conversion to paid | Never | Never |
| Auto-billing | Never | Never |
| Account/games/training history on future plan changes | Preserved | Preserved |

Current capabilities are deliberately **not paywalled at launch**. Future Premium gating is pre-registered only for new professional-depth capabilities such as unlimited personal chess memory, deeper position similarity, micro-course generation, Opening Novelty Forge, professional game-plan compilation, human-style sparring, Ghost Player, Coach/Academy mode, advanced exports and priority deep analysis.

## Built

### Brand and identity

- retained original ChessAnvil knight/anvil identity
- new horizontal React wordmark lockup
- dark, light and monochrome SVG mark variants
- optimized 8 KB WebP forge mark
- favicon preserved
- app manifest added
- existing 1200×630 OG/social asset preserved
- header, footer and auth/account branding updated

### Landing page

`/` remains the canonical product homepage and now includes:

- hero: “Your personal chess coach that learns how you play.”
- Start Training Free CTA
- See How It Works CTA
- direct Play the computer regression-safe CTA
- privacy/Stockfish/evidence/Internet Identity trust strip
- four-step product flow
- evidence → diagnosis → player model → training → new evidence loop
- full intelligence stack visualization
- flagship feature grid
- dedicated Chess MRI and Personal Chess Graph demo sections
- Meta-Coach/Omega explanation
- Phase 34–35 PlayerOS, causal-learning and competitive-intelligence systems
- onboarding sequence
- engine-vs-ChessAnvil differentiation section
- Free + Premium Coming Soon pricing section
- launch-access caveat
- no-automatic-billing notice
- privacy/trust section
- FAQ
- final CTA

Demonstration charts are explicitly labelled as demo data.

### Controlled maximalism

- existing foundry / Swiss / neo-brutalist design system extended
- oversized editorial typography
- analytical grids and diagnostic cards
- chess-coordinate/grid motifs
- SVG/CSS-only motion
- reduced-motion fallback
- no decorative video dependency
- no new heavy third-party visual dependency

### Entitlements and ads

Centralized launch policy lives in:

- `src/frontend/src/lib/monetization/entitlements.ts`
- `src/frontend/src/hooks/use-entitlement.ts`

Advertising rules:

- only `FREE` can become ad-eligible
- `PREMIUM_COMING_SOON` is always ad-free
- ads require `VITE_ADS_ENABLED=true`
- no ad provider script is integrated in Phase 36
- authenticated users fail closed while entitlement is loading, preventing a future Premium account from briefly loading a Free-tier ad request
- Premium does not hide ads with CSS; future provider loading must remain behind the centralized eligibility gate

### SEO → product funnel

Contextual non-doorway CTAs were added to useful existing public content:

- opening detail → Analyze this opening
- endgame detail → Train this endgame skill
- tactical detail → Profile your calculation

No new thin `/pricing` route was added. Pricing is substantial on the homepage, preserving the existing 240-route public SEO surface.

### Analytics hooks

A provider-neutral, privacy-conscious event contract now covers:

- homepage view
- Free CTA
- Premium interest CTA
- pricing view
- onboarding start
- sign-in
- first game import
- first analysis
- first training session

No analytics provider is injected and no Principal, PGN, FEN, email or chess evidence is emitted by the contract.

### Structured data and metadata

- homepage SoftwareApplication node added alongside existing Organization, WebSite and WebPage schema
- homepage/site descriptions upgraded to the personal-chess-intelligence positioning
- manifest and app icon references added
- canonical host remains `https://chessanvil.com`
- forbidden-host build guardrail remains intact

## Guardrails preserved

- all Phases 1–35 preserved
- Stockfish/WASM preserved
- no required external AI/LLM dependency
- no required external API dependency for core intelligence
- no WebSocket multiplayer dependency
- local-first deterministic architecture preserved
- Internet Identity preserved
- backend schema/migrations untouched
- no automatic billing
- no checkout dependency
- no fake Premium price, countdown, discount or deadline
- no automatic conversion from Free to paid
- no player-history deletion on plan changes
- no new thin SEO routes
- existing 240 public prerender routes / 10 child sitemap model preserved

## New files

- `PHASE36_VALIDATE_USERLAND.sh`
- `src/frontend/scripts/phase36-audit.mjs`
- `src/frontend/scripts/phase36-entitlement-runtime.mjs`
- `src/frontend/tsconfig.phase36.json`
- `src/frontend/src/hooks/use-entitlement.ts`
- `src/frontend/src/lib/product-analytics.ts`
- `src/frontend/src/components/brand/ChessAnvilWordmark.tsx`
- `src/frontend/src/components/marketing/LandingVisuals.tsx`
- `src/frontend/src/components/marketing/ProductFunnelCta.tsx`
- `src/frontend/public/site.webmanifest`
- `src/frontend/public/assets/brand/chessanvil-mark-dark.svg`
- `src/frontend/public/assets/brand/chessanvil-mark-light.svg`
- `src/frontend/public/assets/brand/chessanvil-mark-mono.svg`
- `src/frontend/public/assets/brand/chessanvil-forge-mark.webp`

## Modified integration files

- `src/frontend/index.html`
- `src/frontend/src/config/site.json`
- `src/frontend/src/index.css`
- `src/frontend/src/lib/monetization/entitlements.ts`
- `src/frontend/src/lib/structured-data.ts`
- `src/frontend/src/components/monetization/ContentAdSlot.tsx`
- `src/frontend/src/components/layout/SiteHeader.tsx`
- `src/frontend/src/components/layout/MobileNav.tsx`
- `src/frontend/src/components/layout/SiteFooter.tsx`
- `src/frontend/src/components/training/GameImportPanel.tsx`
- `src/frontend/src/pages/HomePage.tsx`
- `src/frontend/src/pages/AccountPage.tsx`
- `src/frontend/src/pages/AnalysisPage.tsx`
- `src/frontend/src/pages/TrainingPage.tsx`
- `src/frontend/src/pages/OpeningDetailPage.tsx`
- `src/frontend/src/pages/EndgameDetailPage.tsx`
- `src/frontend/src/pages/TacticDetailPage.tsx`

## REVIEW items after source handoff

1. Run the full UserLAnd validation script and fix any dependency-backed TypeScript/Biome/test/build issue before PASS.
2. Deploy a Caffeine draft only after all validation gates clear.
3. Live-smoke-test homepage anchors, Internet Identity, Stockfish, training persistence, mobile layout, canonicals, 404s and sitemap/robots behavior.
4. Do not add an ad provider until provider/privacy/consent requirements are chosen. When added, keep its loader behind `shouldLoadAds`/`useEntitlement`.
5. Premium pricing, billing frequency and checkout remain intentionally undefined until a later explicit phase.
