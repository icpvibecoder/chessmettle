/**
 * SEO metadata coverage.
 *
 * Public pages must expose a title, meta description, and self-canonical in
 * crawlable HTML, and the 404 must be noindex. These tests exercise the pure
 * `resolveSeo`/`applySeo` helpers that every route's `useSeo` calls.
 */

import { applySeo, formatTitle, resolveSeo } from "@/lib/seo";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
  absoluteUrl,
  canonicalUrl,
} from "@/lib/site-config";
import { beforeEach, describe, expect, it } from "vitest";

describe("formatTitle", () => {
  it("appends the brand suffix", () => {
    expect(formatTitle("Play chess")).toBe(`Play chess — ${SITE_NAME}`);
  });

  it("does not double the brand suffix", () => {
    expect(formatTitle(`${SITE_NAME} home`)).toBe(`${SITE_NAME} home`);
  });

  it("falls back to the brand and tagline for an empty title", () => {
    expect(formatTitle("")).toContain(SITE_NAME);
  });
});

describe("canonicalUrl", () => {
  it("builds an absolute canonical from a root-relative path", () => {
    expect(canonicalUrl("/play")).toBe(`${SITE_ORIGIN}/play`);
  });

  it("normalizes the root path", () => {
    expect(canonicalUrl("/")).toBe(`${SITE_ORIGIN}/`);
  });

  it("strips query strings and fragments", () => {
    expect(canonicalUrl("/play?x=1#y")).toBe(`${SITE_ORIGIN}/play`);
  });

  it("leaves absolute URLs untouched", () => {
    expect(absoluteUrl("https://example.com/x")).toBe("https://example.com/x");
  });
});

describe("resolveSeo", () => {
  it("resolves title, description, and canonical for a public page", () => {
    const seo = resolveSeo({
      title: "Play chess against the computer",
      description: "Play Stockfish in your browser.",
      path: "/play",
    });
    expect(seo.title).toBe(`Play chess against the computer — ${SITE_NAME}`);
    expect(seo.description).toBe("Play Stockfish in your browser.");
    expect(seo.canonical).toBe(`${SITE_ORIGIN}/play`);
    expect(seo.noindex).toBe(false);
  });

  it("falls back to the site description when none is given", () => {
    const seo = resolveSeo({ title: "Home", path: "/" });
    expect(seo.description).toBe(SITE_DESCRIPTION);
  });

  it("marks a noindex page", () => {
    const seo = resolveSeo({
      title: "Page not found",
      path: "/404",
      noindex: true,
    });
    expect(seo.noindex).toBe(true);
  });
});

describe("applySeo", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.title = "";
  });

  it("writes the title, description, and self-canonical to the head", () => {
    applySeo(
      resolveSeo({
        title: "Play chess against the computer",
        description: "Play Stockfish in your browser.",
        path: "/play",
      }),
    );

    expect(document.title).toBe(
      `Play chess against the computer — ${SITE_NAME}`,
    );
    expect(
      document.head
        .querySelector('meta[name="description"]')
        ?.getAttribute("content"),
    ).toBe("Play Stockfish in your browser.");
    expect(
      document.head
        .querySelector('link[rel="canonical"]')
        ?.getAttribute("href"),
    ).toBe(`${SITE_ORIGIN}/play`);
    expect(
      document.head
        .querySelector('meta[name="robots"]')
        ?.getAttribute("content"),
    ).toBe("index, follow, max-image-preview:large");
  });

  it("emits noindex and omits the canonical for a 404", () => {
    applySeo(
      resolveSeo({ title: "Page not found", path: "/404", noindex: true }),
    );
    expect(
      document.head
        .querySelector('meta[name="robots"]')
        ?.getAttribute("content"),
    ).toBe("noindex, nofollow");
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it("is idempotent across repeated calls", () => {
    const seo = resolveSeo({ title: "Home", path: "/" });
    applySeo(seo);
    applySeo(seo);
    expect(
      document.head.querySelectorAll('link[rel="canonical"]'),
    ).toHaveLength(1);
    expect(
      document.head.querySelectorAll('meta[name="description"]'),
    ).toHaveLength(1);
  });
});
