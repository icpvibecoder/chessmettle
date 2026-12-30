/**
 * JSON-LD structured-data builders. Phase 47 keeps the existing API but lets
 * localized pages set inLanguage explicitly so visible copy and schema agree.
 */

import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
  SITE_TAGLINE,
  absoluteUrl,
} from "@/lib/site-config";

export interface JsonLdNode {
  "@type": string;
  [key: string]: unknown;
}

export interface BreadcrumbEntry {
  label: string;
  href: string;
}

export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

export function organizationNode(): JsonLdNode {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    slogan: SITE_TAGLINE,
    description: SITE_DESCRIPTION,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_ORIGIN}/assets/generated/chessmettle-logo.dim_512x512.png`,
      width: 512,
      height: 512,
    },
  };
}

export function websiteNode(inLanguage = "en"): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    description: SITE_DESCRIPTION,
    inLanguage,
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function webPageNode(input: {
  path: string;
  name: string;
  description: string;
  inLanguage?: string;
}): JsonLdNode {
  const url = absoluteUrl(input.path);
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: input.name,
    description: input.description,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORGANIZATION_ID },
    inLanguage: input.inLanguage ?? "en",
  };
}

export function articleNode(input: {
  path: string;
  headline: string;
  description: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  inLanguage?: string;
  authorName?: string;
}): JsonLdNode {
  const url = absoluteUrl(input.path);
  const node: JsonLdNode = {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: input.headline,
    description: input.description,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    author: {
      "@type": "Organization",
      name: input.authorName ?? "ChessMettle Editorial",
      url: `${SITE_ORIGIN}/editorial-policy`,
    },
    publisher: { "@id": ORGANIZATION_ID },
    image:
      input.image ??
      `${SITE_ORIGIN}/assets/generated/chessmettle-og.dim_1200x630.jpg`,
    inLanguage: input.inLanguage ?? "en",
  };
  if (input.datePublished) node.datePublished = input.datePublished;
  if (input.dateModified) node.dateModified = input.dateModified;
  return node;
}

export function breadcrumbNode(entries: BreadcrumbEntry[]): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: entries.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.label,
      item: absoluteUrl(entry.href),
    })),
  };
}

export function faqPageNode(
  entries: Array<{ q: string; a: string }>,
): JsonLdNode {
  return {
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.a,
      },
    })),
  };
}

export function webApplicationNode(input: {
  path: string;
  name: string;
  description: string;
  inLanguage?: string;
}): JsonLdNode {
  const url = absoluteUrl(input.path);
  return {
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name: input.name,
    url,
    description: input.description,
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript and WebAssembly.",
    isAccessibleForFree: true,
    inLanguage: input.inLanguage ?? "en",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function collectionPageNode(input: {
  path: string;
  name: string;
  description: string;
  inLanguage?: string;
}): JsonLdNode {
  const url = absoluteUrl(input.path);
  return {
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    url,
    name: input.name,
    description: input.description,
    isPartOf: { "@id": WEBSITE_ID },
    publisher: { "@id": ORGANIZATION_ID },
    inLanguage: input.inLanguage ?? "en",
  };
}

export function itemListNode(
  path: string,
  items: Array<{ name: string; path: string }>,
): JsonLdNode {
  const url = absoluteUrl(path);
  return {
    "@type": "ItemList",
    "@id": `${url}#items`,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  };
}

export function openingDatasetNode(): JsonLdNode {
  const url = absoluteUrl("/data");
  return {
    "@type": "Dataset",
    "@id": `${url}#opening-reference-v1`,
    name: "ChessMettle Opening Reference Dataset",
    description:
      "Curated ChessMettle opening families and variations with ECO labels, UCI move sequences, structures and motifs.",
    version: "1.0.0",
    url,
    creator: { "@id": ORGANIZATION_ID },
    publisher: { "@id": ORGANIZATION_ID },
    license: `${SITE_ORIGIN}/methodology`,
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: absoluteUrl("/data/chessmettle-opening-reference-v1.csv"),
      },
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: absoluteUrl("/data/chessmettle-opening-reference-v1.json"),
      },
    ],
  };
}

export function jsonLdGraph(nodes: JsonLdNode[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  });
}

/** Phase 36 product schema for the canonical ChessMettle homepage. */
export function softwareApplicationNode(): JsonLdNode {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE_ORIGIN}/#software-application`,
    name: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    description: SITE_DESCRIPTION,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any modern browser with WebAssembly support",
    browserRequirements: "Requires JavaScript and WebAssembly.",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      category: "Launch access",
      description:
        "Current ChessMettle capabilities are available on the Free launch tier. Premium pricing is not yet available.",
    },
    featureList: [
      "Stockfish/WASM chess analysis",
      "Chess MRI",
      "Personal Chess Graph",
      "Meta-Coach and learning optimization",
      "PlayerOS",
      "Personal curriculum",
      "Repertoire intelligence",
      "Competitive intelligence",
    ],
    publisher: { "@id": ORGANIZATION_ID },
  };
}
