import { liteFallbackProvenance } from "@/hooks/use-stockfish";
import {
  LEGACY_PORTABLE_COACHING_SCHEMA,
  PORTABLE_COACHING_SCHEMA,
  collectPortableCoachingData,
  parsePortableCoachingData,
  restorePortableCoachingData,
  serializePortableCoachingData,
} from "@/lib/account/portable-coaching-data";
import { describe, expect, it } from "vitest";

class MemoryStorage {
  private values = new Map<string, string>();
  failOnKey: string | null = null;

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (key === this.failOnKey) throw new Error("simulated storage failure");
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

describe("Repair R3 — official browser test setup", () => {
  it("provides matchMedia to responsive components", () => {
    const result = window.matchMedia("(max-width: 767px)");
    expect(result.media).toBe("(max-width: 767px)");
    expect(result.matches).toBe(false);
    expect(typeof result.addEventListener).toBe("function");
  });

  it("serializes BigInt using the same JSON behavior installed by the app", () => {
    expect(JSON.stringify({ value: 42n })).toBe('{"value":"42"}');
  });
});

describe("Repair R3 — objective engine provenance", () => {
  it("attributes an actual Lite fallback result to Lite and keeps the failed tier reason separate", () => {
    const provenance = liteFallbackProvenance(
      {
        scoreCp: 37,
        mateIn: null,
        depth: 14,
        bestMove: "e2e4",
        pv: ["e2e4", "e7e5"],
      },
      "maximum",
      "maximum provider unavailable",
    );

    expect(provenance.providerId).toBe("stockfish-19-lite");
    expect(provenance.engineName).toBe("Stockfish 19 Lite");
    expect(provenance.budget.modeRequested).toBe("maximum");
    expect(provenance.budget.modeActual).toBe("quick");
    expect(provenance.completedDepth).toBe(14);
    expect(provenance.actualFallback).toBe("maximum provider unavailable");
  });
});

describe("Repair R3 — portable coaching evidence", () => {
  it("round-trips the allowlisted coaching evidence without exporting unrelated local data", () => {
    const source = new MemoryStorage();
    source.setItem("chessanvil.mistakes.v2", '[{"id":"m1"}]');
    source.setItem("chessanvil.review-ledger.v2", '[{"id":"r1"}]');
    source.setItem("unrelated.secret", "must-not-export");

    const serialized = serializePortableCoachingData(
      collectPortableCoachingData(source),
    );
    expect(serialized).toContain("chessanvil.mistakes.v2");
    expect(serialized).not.toContain("unrelated.secret");

    const parsed = parsePortableCoachingData(serialized);
    expect(parsed).not.toBeNull();
    if (!parsed) return;

    const target = new MemoryStorage();
    expect(restorePortableCoachingData(parsed, target)).toBe(2);
    expect(target.getItem("chessanvil.mistakes.v2")).toBe('[{"id":"m1"}]');
    expect(target.getItem("chessanvil.review-ledger.v2")).toBe('[{"id":"r1"}]');
  });

  it("accepts the legacy v1 export schema and normalizes it to ChessMettle v2", () => {
    const legacy = JSON.stringify({
      schema: LEGACY_PORTABLE_COACHING_SCHEMA,
      exportedAt: "2026-10-05T00:00:00.000Z",
      values: { "chessanvil.mistakes.v2": '[{"id":"legacy-m1"}]' },
    });

    const parsed = parsePortableCoachingData(legacy);
    expect(parsed).not.toBeNull();
    expect(parsed?.schema).toBe(PORTABLE_COACHING_SCHEMA);
    expect(parsed?.values["chessanvil.mistakes.v2"]).toContain("legacy-m1");
  });

  it("rejects unknown storage keys instead of importing arbitrary browser state", () => {
    const invalid = JSON.stringify({
      schema: PORTABLE_COACHING_SCHEMA,
      exportedAt: "2026-10-06T00:00:00.000Z",
      values: { "unrelated.secret": "nope" },
    });
    expect(parsePortableCoachingData(invalid)).toBeNull();
  });

  it("rolls back earlier writes when a restore fails mid-import", () => {
    const target = new MemoryStorage();
    target.setItem("chessanvil.mistakes.v2", "before-mistakes");
    target.setItem("chessanvil.review-ledger.v2", "before-ledger");
    target.failOnKey = "chessanvil.review-ledger.v2";

    expect(() =>
      restorePortableCoachingData(
        {
          schema: PORTABLE_COACHING_SCHEMA,
          exportedAt: "2026-10-06T00:00:00.000Z",
          values: {
            "chessanvil.mistakes.v2": "after-mistakes",
            "chessanvil.review-ledger.v2": "after-ledger",
          },
        },
        target,
      ),
    ).toThrow("could not restore");

    expect(target.getItem("chessanvil.mistakes.v2")).toBe("before-mistakes");
    expect(target.getItem("chessanvil.review-ledger.v2")).toBe("before-ledger");
  });
});
