/**
 * Canonical host coverage.
 *
 * The accepted canonical site origin is `https://chessmettle.com`. The
 * invariant suite (`site-origin-consistency.test.ts`) proves every SEO surface
 * agrees with `SITE_ORIGIN`; this suite pins the *accepted host literal* so a
 * future re-point of the config cannot silently ship a different domain.
 *
 * Surfaces covered: `config/site.json`, robots.txt, the sitemap index, every
 * child sitemap (including localized ones), and the index.html Open Graph /
 * Twitter image tags.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SITE_ORIGIN, SITE_SOCIAL_IMAGE } from "@/lib/site-config";
import { describe, expect, it } from "vitest";

const CANONICAL_HOST = "chessmettle.com";
const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;

const FRONTEND_DIR = process.cwd();
const PUBLIC_DIR = resolve(FRONTEND_DIR, "public");

function readPublic(name: string): string {
  return readFileSync(`${PUBLIC_DIR}/${name}`, "utf8");
}

function readIndexHtml(): string {
  return readFileSync(resolve(FRONTEND_DIR, "index.html"), "utf8");
}

function sitemapIndexLocs(): string[] {
  return [...readPublic("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
}

function childSitemapNames(): string[] {
  return sitemapIndexLocs().map((loc) =>
    loc.replace(`${CANONICAL_ORIGIN}/`, ""),
  );
}

function locsIn(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

describe("canonical host", () => {
  it("is the accepted chessmettle.com origin", () => {
    expect(SITE_ORIGIN).toBe(CANONICAL_ORIGIN);
  });

  it("is the host recorded in config/site.json", () => {
    const config = JSON.parse(
      readFileSync(resolve(FRONTEND_DIR, "src/config/site.json"), "utf8"),
    ) as { productionOrigin: string };

    expect(config.productionOrigin).toBe(CANONICAL_ORIGIN);
  });
});

describe("robots.txt canonical host", () => {
  it("points its sitemap at chessmettle.com", () => {
    expect(readPublic("robots.txt")).toContain(
      `Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`,
    );
  });
});

describe("sitemap canonical host", () => {
  it("lists every child sitemap on chessmettle.com", () => {
    const locs = sitemapIndexLocs();

    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) {
      expect(loc.startsWith(`${CANONICAL_ORIGIN}/`)).toBe(true);
    }
  });

  it("keeps every child sitemap URL on chessmettle.com", () => {
    const names = childSitemapNames();

    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const locs = locsIn(readPublic(name));

      expect(locs.length).toBeGreaterThan(0);
      for (const loc of locs) {
        expect(loc.startsWith(`${CANONICAL_ORIGIN}/`)).toBe(true);
      }
    }
  });

  it("keeps the legacy chessanvil.com host out of shipped sitemaps", () => {
    const names = ["sitemap.xml", ...childSitemapNames()];

    for (const name of names) {
      expect(readPublic(name)).not.toContain("chessanvil.com");
    }
  });
});

describe("index.html social metadata canonical host", () => {
  it("serves the Open Graph image from chessmettle.com", () => {
    const ogImage = readIndexHtml().match(
      /<meta\s+property="og:image"\s+content="([^"]+)"/,
    )?.[1];

    expect(ogImage).toBe(SITE_SOCIAL_IMAGE);
    expect(ogImage?.startsWith(`${CANONICAL_ORIGIN}/`)).toBe(true);
  });

  it("serves the Twitter image from chessmettle.com", () => {
    const twitterImage = readIndexHtml().match(
      /<meta\s+name="twitter:image"\s+content="([^"]+)"/,
    )?.[1];

    expect(twitterImage).toBe(SITE_SOCIAL_IMAGE);
    expect(twitterImage?.startsWith(`${CANONICAL_ORIGIN}/`)).toBe(true);
  });
});
