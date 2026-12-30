import {
  CLOUD_SYNC_KEYS,
  MAX_CLOUD_ENTRY_CHARS,
  parseCloudSnapshot,
  restoreDeviceSnapshot,
  serializeCloudSnapshot,
} from "@/lib/account/cloud-snapshot";
import { beforeEach, describe, expect, it, vi } from "vitest";

const exportedAt = "2026-09-30T12:00:00.000Z";

describe("Phase 6D cloud snapshot boundaries", () => {
  beforeEach(() => window.localStorage.clear());

  it("accepts only the explicit ChessMettle progress allowlist", () => {
    const payload = JSON.stringify({
      version: 1,
      exportedAt,
      values: { evil: "secret" },
    });
    expect(parseCloudSnapshot(payload)).toBeNull();
  });

  it("rejects oversized individual entries before upload", () => {
    expect(() =>
      serializeCloudSnapshot({
        version: 1,
        exportedAt,
        values: { [CLOUD_SYNC_KEYS[0]]: "x".repeat(MAX_CLOUD_ENTRY_CHARS + 1) },
      }),
    ).toThrow(/not safe to sync/i);
  });

  it("restores only allowlisted keys", () => {
    const count = restoreDeviceSnapshot({
      version: 1,
      exportedAt,
      values: { [CLOUD_SYNC_KEYS[0]]: "[]" },
    });
    expect(count).toBe(1);
    expect(window.localStorage.getItem(CLOUD_SYNC_KEYS[0])).toBe("[]");
    expect(window.localStorage.length).toBe(1);
  });

  it("rolls back earlier writes when storage rejects a later write", () => {
    const first = CLOUD_SYNC_KEYS[0];
    const second = CLOUD_SYNC_KEYS[1];
    window.localStorage.setItem(first, "before");
    const original = Storage.prototype.setItem;
    let writes = 0;
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(function (this: Storage, key: string, value: string) {
        writes += 1;
        if (writes === 2) throw new Error("quota");
        return original.call(this, key, value);
      });
    expect(() =>
      restoreDeviceSnapshot({
        version: 1,
        exportedAt,
        values: { [first]: "after", [second]: "new" },
      }),
    ).toThrow(/could not restore/i);
    spy.mockRestore();
    expect(window.localStorage.getItem(first)).toBe("before");
    expect(window.localStorage.getItem(second)).toBeNull();
  });
});
