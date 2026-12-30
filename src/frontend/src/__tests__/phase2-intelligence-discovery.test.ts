import { INTELLIGENCE_DIRECTORY } from "@/data/intelligence-directory";
import { productHref } from "@/i18n/product-ui";
import { describe, expect, it } from "vitest";

describe("Phase 2 intelligence discovery", () => {
  it("keeps intelligence system ids unique and routes each item to a real product surface", () => {
    const ids = INTELLIGENCE_DIRECTORY.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(INTELLIGENCE_DIRECTORY.length).toBeGreaterThanOrEqual(24);
    for (const item of INTELLIGENCE_DIRECTORY) {
      expect(item.href.startsWith("/")).toBe(true);
      expect(item.title.trim().length).toBeGreaterThan(2);
      expect(item.summary.trim().length).toBeGreaterThan(20);
    }
  });

  it("exposes the flagship personal-intelligence systems", () => {
    const ids = new Set(INTELLIGENCE_DIRECTORY.map((item) => item.id));
    for (const id of [
      "chess-mri",
      "personal-graph",
      "position-dna",
      "meta-coach",
      "player-os",
      "curriculum",
      "calculation-profiler",
      "repertoire-intelligence",
      "adversarial-sparring",
      "digital-twin",
      "progress-overview",
    ]) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it("preserves query and hash when carrying locale into a deep link", () => {
    expect(productHref("/analysis?lab=move-lab#advanced-engine", "fr")).toBe(
      "/analysis?lab=move-lab&lang=fr#advanced-engine",
    );
  });
});
