import {
  flushPendingProductMetrics,
  initializeProductAnalyticsSession,
  maybeTrackSuccessfulSignIn,
  trackProductEvent,
} from "@/lib/product-analytics";
import { beforeEach, describe, expect, it, vi } from "vitest";

describe("Phase 4 privacy-preserving product measurement", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-04T10:00:00Z"));
  });

  it("queues only bounded aggregate fields after a usable analysis result", async () => {
    trackProductEvent("analysis_completed", {
      source: "pgn-analysis",
      entry: "analysis.pgn",
      locale: "fr",
      path: "/analysis?lang=fr&private=never-send",
    });
    const sent: unknown[] = [];
    await flushPendingProductMetrics(async (input) => {
      sent.push(input);
      return true;
    });
    expect(sent).toHaveLength(2); // completion + first activation cohort
    const serialized = JSON.stringify(sent, (_key, value) =>
      typeof value === "bigint" ? value.toString() : value,
    );
    expect(serialized).toContain("analysis_completed");
    expect(serialized).toContain("activation_cohort");
    expect(serialized).not.toContain("private=never-send");
    expect(serialized).not.toContain("/analysis?");
  });

  it("emits one session denominator per browser session", async () => {
    initializeProductAnalyticsSession();
    initializeProductAnalyticsSession();
    const sent: unknown[] = [];
    await flushPendingProductMetrics(async (input) => {
      sent.push(input);
      return true;
    });
    expect(JSON.stringify(sent)).toContain("session_started");
    expect(sent).toHaveLength(1);
  });

  it("labels the D7 return window only during days 7 through 13", async () => {
    trackProductEvent("training_completed", {
      entry: "training.starter",
      locale: "en",
    });
    await flushPendingProductMetrics(async () => true);
    window.sessionStorage.clear();
    vi.setSystemTime(new Date("2026-10-12T10:00:00Z")); // day 8
    initializeProductAnalyticsSession();
    const sent: unknown[] = [];
    await flushPendingProductMetrics(async (input) => {
      sent.push(input);
      return true;
    });
    expect(JSON.stringify(sent)).toContain("return_d7_window");
    expect(JSON.stringify(sent)).not.toContain("return_d30_window");
  });

  it("does not record sign-in success until authentication actually succeeds", async () => {
    trackProductEvent("sign_in_attempted", { entry: "header.signin" });
    maybeTrackSuccessfulSignIn(false);
    let sent: unknown[] = [];
    await flushPendingProductMetrics(async (input) => {
      sent.push(input);
      return true;
    });
    expect(JSON.stringify(sent)).toContain("sign_in_attempted");
    expect(JSON.stringify(sent)).not.toContain("sign_in_succeeded");

    maybeTrackSuccessfulSignIn(true);
    sent = [];
    await flushPendingProductMetrics(async (input) => {
      sent.push(input);
      return true;
    });
    expect(JSON.stringify(sent)).toContain("sign_in_succeeded");
  });
});
