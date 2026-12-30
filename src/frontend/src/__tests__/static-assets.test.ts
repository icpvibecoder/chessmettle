/**
 * Static SEO asset coverage.
 *
 * The production sitemap is a sitemap index whose child sitemaps contain
 * the actual public URLs.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AVAILABLE_NAV, SITE_ORIGIN } from "@/lib/site-config";
import { describe, expect, it } from "vitest";

const PUBLIC_DIR = resolve(process.cwd(), "public");

function readPublic(name: string): string {
  return readFileSync(`${PUBLIC_DIR}/${name}`, "utf8");
}

function sitemapChildren(): string[] {
  const index = readPublic("sitemap.xml");

  return [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
    match[1].replace(`${SITE_ORIGIN}/`, ""),
  );
}

function readPageSitemaps(): string {
  return sitemapChildren()
    .map((name) => readPublic(name))
    .join("\n");
}

describe("robots.txt", () => {
  it("allows crawling and points at the sitemap", () => {
    const robots = readPublic("robots.txt");

    expect(robots).toMatch(/User-agent:\s*\*/);
    expect(robots).toMatch(/Allow:\s*\//);
    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  });

  it("disallows the 404 page", () => {
    expect(readPublic("robots.txt")).toMatch(/Disallow:\s*\/404/);
  });
});

describe("sitemap.xml", () => {
  it("is a sitemap index containing shipped child sitemaps", () => {
    const index = readPublic("sitemap.xml");
    const children = sitemapChildren();

    expect(index).toContain("<sitemapindex");
    expect(children.length).toBeGreaterThan(0);

    for (const child of children) {
      expect(child).toMatch(/^(?:sitemaps\/)?sitemap-[a-z0-9-]+\.xml$/);
      expect(() => readPublic(child)).not.toThrow();
    }
  });

  it("lists real public URLs on the production origin", () => {
    const sitemap = readPageSitemaps();

    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => match[1],
    );

    expect(locs.length).toBeGreaterThan(0);
    expect(new Set(locs).size).toBe(locs.length);

    for (const loc of locs) {
      expect(loc.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
      expect(loc).not.toContain("/404");
    }
  });

  it("contains every available navigation destination", () => {
    const sitemap = readPageSitemaps();

    for (const item of AVAILABLE_NAV) {
      expect(sitemap).toContain(`${SITE_ORIGIN}${item.href}`);
    }

    expect(sitemap).not.toContain(`${SITE_ORIGIN}/404`);
  });

  it("keeps personal app routes out of the public sitemap", () => {
    const sitemap = readPageSitemaps();
    const privatePaths = [
      "/account",
      "/training",
      "/training/mistakes",
      "/openings/repertoire",
    ];

    for (const path of privatePaths) {
      expect(sitemap).not.toContain(`${SITE_ORIGIN}${path}`);
    }
  });

  it("matches the authoritative legacy + localized URL inventories", () => {
    const sitemap = readPageSitemaps();
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => match[1],
    );
    const policy = JSON.parse(readPublic("multilingual-url-policy.json")) as {
      legacyUrlCount: number;
      localizedUrlCount: number;
      legacy: Array<{ url: string; path: string }>;
      localized: Array<{ url: string; path: string }>;
    };
    // The policy inventory records the legacy host; the shipped sitemap is
    // re-pointed to the canonical origin. Compare host-independent paths so
    // the inventory still guards the URL set while the origin may change.
    const expectedPaths = [...policy.legacy, ...policy.localized].map(
      (item) => item.path,
    );
    const locPaths = locs.map((loc) => new URL(loc).pathname);

    expect(policy.legacyUrlCount).toBe(policy.legacy.length);
    expect(policy.localizedUrlCount).toBe(policy.localized.length);
    expect(locs).toHaveLength(policy.legacyUrlCount + policy.localizedUrlCount);
    expect(new Set(locPaths)).toEqual(new Set(expectedPaths));
  });
});

describe("forbidden hosts", () => {
  const FORBIDDEN = [
    /caffeine\.xyz/i,
    /localhost/i,
    /127\.0\.0\.1/,
    /staging/i,
    /preview\./i,
    /ngrok/i,
  ];

  it("keeps forbidden hosts out of shipped SEO assets", () => {
    const names = ["robots.txt", "sitemap.xml", ...sitemapChildren()];

    for (const name of names) {
      const content = readPublic(name);

      for (const pattern of FORBIDDEN) {
        expect(content).not.toMatch(pattern);
      }
    }
  });

  it("uses a single production origin with no forbidden host", () => {
    for (const pattern of FORBIDDEN) {
      expect(SITE_ORIGIN).not.toMatch(pattern);
    }

    expect(SITE_ORIGIN).toMatch(/^https:\/\//);
  });
});
