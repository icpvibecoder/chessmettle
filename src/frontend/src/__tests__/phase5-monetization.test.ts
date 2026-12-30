import {
  advertisementLabel,
  isAdSafePath,
  isValidAdsensePublisherId,
  isValidAdsenseSlotId,
} from "@/lib/monetization/ads-provider";
import { describe, expect, it } from "vitest";

describe("Phase 5 monetization guardrails", () => {
  it("validates only shaped AdSense identifiers", () => {
    expect(isValidAdsensePublisherId(`ca-pub-${"1".repeat(16)}`)).toBe(true);
    expect(isValidAdsensePublisherId(`pub-${"1".repeat(16)}`)).toBe(false);
    expect(isValidAdsensePublisherId("ca-pub-REPLACE_WITH_REAL_ID")).toBe(
      false,
    );
    expect(isValidAdsenseSlotId("1".repeat(10))).toBe(true);
    expect(isValidAdsenseSlotId("slot-demo")).toBe(false);
  });

  it("hard-blocks ads from private and core interaction routes", () => {
    for (const path of [
      "/account",
      "/analysis",
      "/training",
      "/play/computer",
      "/puzzles/daily",
      "/openings/repertoire",
      "/intelligence",
      "/mistakes",
    ]) {
      expect(isAdSafePath(path)).toBe(false);
    }
    expect(isAdSafePath("/learn/blunder-check")).toBe(true);
    expect(isAdSafePath("/research/position-dna-method")).toBe(true);
  });

  it("labels ads natively on the currently published locales", () => {
    expect(advertisementLabel("en")).toBe("Advertisement");
    expect(advertisementLabel("fr")).toBe("Publicité");
    expect(advertisementLabel("ru")).toBe("Реклама");
    expect(advertisementLabel("zh-hans")).toBe("广告");
  });
});
