# ChessMettle SEO notes (coverage & language)

## Preferred English URL pattern
- Unprefixed English URLs are canonical for ranking pages (e.g. /learn/backward-pawn, /analysis, /tools/...).
- /en/* pages are language alternates. x-default points to the unprefixed English URL.
- Do not mass-redirect unprefixed ranking URLs.

## Language integration
- Localized pages live under /en, /fr, /ru, /zh-hans.
- Each localized page has a self-referencing canonical and reciprocal hreflang (en, fr, ru, zh-Hans, x-default).
- Language sitemaps are at /sitemaps/sitemap-{lang}.xml and are listed in the main sitemap index.

## noindex policy (intentional)
These pages remain noindex:
- /account, /training, /intelligence, /reference, /mistakes, /404
- Analysis pages when a ?fen= query parameter is present

Public learn, opening, tool, endgame, and core pages are indexable.

## Domain
- All public references use chessmettle.com.
- Old chessanvil.com URLs should 301 once to the equivalent chessmettle.com URL (one hop). Do not create redirect chains.
