/**
 * Shared pristine HTML shell utilities for build-time prerenderers.
 *
 * Never mutate an already-populated page body to create another page. Extract
 * only Vite's runtime asset tags from the emitted shell/page and render a fresh
 * document for each public/static route. This prevents page body/schema bleed
 * between the legacy public prerenderer and the multilingual prerenderer.
 */

const normalizeAssetTag = (tag) => String(tag).replaceAll('./assets/', '/assets/');

export function extractRuntimeAssets(html) {
  const cssLinks = [...String(html).matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)]
    .map((match) => normalizeAssetTag(match[0]));
  const moduleScripts = [...String(html).matchAll(/<script\b[^>]*type=["']module["'][^>]*src=["'][^"']+["'][^>]*><\/script>/gi)]
    .map((match) => normalizeAssetTag(match[0]));
  return { cssLinks, moduleScripts };
}

export function renderStaticDocument({
  lang = 'en',
  dir = 'ltr',
  title,
  description,
  robots,
  canonical = null,
  alternates = [],
  social = null,
  jsonLd = null,
  body,
  cssLinks = [],
  moduleScripts = [],
  themeColor = '#12141c',
  favicon = '/favicon.ico',
}) {
  const alternateTags = alternates
    .map((item) => `  <link rel="alternate" hreflang="${item.hreflang}" href="${item.href}" />`)
    .join('\n');
  const socialTags = social ? [
    `  <meta property="og:title" content="${social.title}" />`,
    `  <meta property="og:description" content="${social.description}" />`,
    `  <meta property="og:type" content="${social.type ?? 'website'}" />`,
    `  <meta property="og:url" content="${social.url}" />`,
    ...(social.locale ? [`  <meta property="og:locale" content="${social.locale}" />`] : []),
    ...(social.image ? [
      `  <meta property="og:image" content="${social.image}" />`,
      '  <meta property="og:image:width" content="1200" />',
      '  <meta property="og:image:height" content="630" />',
      '  <meta name="twitter:card" content="summary_large_image" />',
      `  <meta name="twitter:image" content="${social.image}" />`,
    ] : ['  <meta name="twitter:card" content="summary" />']),
    `  <meta name="twitter:title" content="${social.title}" />`,
    `  <meta name="twitter:description" content="${social.description}" />`,
  ].join('\n') : '';
  const jsonLdTag = jsonLd ? `  <script type="application/ld+json" id="multilingual-static-jsonld">${jsonLd}</script>` : '';
  const headParts = [
    '<!DOCTYPE html>',
    `<html lang="${lang}" dir="${dir}" class="dark" style="color-scheme: dark">`,
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    `  <title>${title}</title>`,
    `  <meta name="description" content="${description}" />`,
    `  <meta name="robots" content="${robots}" />`,
    `  <meta name="theme-color" content="${themeColor}" />`,
    ...(canonical ? [`  <link rel="canonical" href="${canonical}" />`] : []),
    ...(favicon ? [`  <link rel="icon" type="image/x-icon" href="${favicon}" />`] : []),
    ...(alternateTags ? [alternateTags] : []),
    ...(socialTags ? [socialTags] : []),
    ...cssLinks.map((tag) => `  ${tag}`),
    ...(jsonLdTag ? [jsonLdTag] : []),
    '</head>',
    '<body>',
    `  <div id="root">${body}</div>`,
    ...moduleScripts.map((tag) => `  ${tag}`),
    '</body>',
    '</html>',
    '',
  ];
  return headParts.join('\n');
}
