/**
 * Site-origin consistency coverage.
 *
 * The canonical origin is a single source of truth (`SITE_ORIGIN`, derived from
 * `config/site.json`). Every shipped SEO surface — the robots sitemap pointer,
 * the sitemap index and its child sitemaps, and the Open Graph / Twitter image
 * metadata in `index.html` — must agree with that one origin. These tests pin
 * the *invariant* (all surfaces share one https origin) rather than any
 * particular host literal, so re-pointing the canonical domain keeps them
 * meaningful.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SITE_ORIGIN, SITE_SOCIAL_IMAGE } from "@/lib/site-config";
import { describe, expect, it } from "vitest";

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
  return sitemapIndexLocs().map((loc) => loc.replace(`${SITE_ORIGIN}/`, ""));
}

describe("SITE_ORIGIN shape", () => {
  it("is a single https origin with no trailing slash", () => {
    expect(SITE_ORIGIN).toMatch(/^https:\/\/[^/]+$/);
  });

  it("carries no forbidden host", () => {
    for (const pattern of [
      /caffeine\.xyz/i,
      /localhost/i,
      /127\.0\.0\.1/,
      /staging/i,
      /preview\./i,
      /ngrok/i,
    ]) {
      expect(SITE_ORIGIN).not.toMatch(pattern);
    }
  });
});

describe("robots.txt origin", () => {
  it("points its sitemap at the canonical origin", () => {
    expect(readPublic("robots.txt")).toContain(
      `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    );
  });
});

describe("sitemap index origin", () => {
  it("lists every child sitemap on the canonical origin", () => {
    const locs = sitemapIndexLocs();

    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) {
      expect(loc.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
    }
  });

  it("resolves every child sitemap to a shipped file", () => {
    for (const name of childSitemapNames()) {
      expect(() => readPublic(name)).not.toThrow();
    }
  });

  it("keeps every child sitemap URL on the canonical origin", () => {
    for (const name of childSitemapNames()) {
      const locs = [...readPublic(name).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (match) => match[1],
      );

      expect(locs.length).toBeGreaterThan(0);
      for (const loc of locs) {
        expect(loc.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
      }
    }
  });
});

describe("index.html social metadata origin", () => {
  it("serves the Open Graph image from the canonical origin", () => {
    const html = readIndexHtml();
    const ogImage = html.match(
      /<meta\s+property="og:image"\s+content="([^"]+)"/,
    )?.[1];

    expect(ogImage).toBe(SITE_SOCIAL_IMAGE);
    expect(ogImage?.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
  });

  it("serves the Twitter image from the canonical origin", () => {
    const html = readIndexHtml();
    const twitterImage = html.match(
      /<meta\s+name="twitter:image"\s+content="([^"]+)"/,
    )?.[1];

    expect(twitterImage).toBe(SITE_SOCIAL_IMAGE);
    expect(twitterImage?.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
  });

  it("keeps the Open Graph and Twitter images identical", () => {
    const html = readIndexHtml();
    const ogImage = html.match(
      /<meta\s+property="og:image"\s+content="([^"]+)"/,
    )?.[1];
    const twitterImage = html.match(
      /<meta\s+name="twitter:image"\s+content="([^"]+)"/,
    )?.[1];

    expect(ogImage).toBe(twitterImage);
  });
});
