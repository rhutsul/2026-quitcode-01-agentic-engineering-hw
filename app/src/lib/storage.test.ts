import { describe, expect, it } from "vitest";
import { BACKUP_KEY, isOnlyCopyAtRisk, loadTickets, saveTickets, STORAGE_KEY } from "./storage";

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  const writes: string[] = [];
  return {
    data,
    writes,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      data.set(key, value);
    },
  };
};

const valid = { id: "a", customer: "c", address: "addr", issue: "issue text", priority: "Normal", status: "Open", createdAt: null };

describe("loadTickets", () => {
  it("returns an empty list and writes nothing when storage is empty", () => {
    const storage = memoryStorage();
    expect(loadTickets(storage)).toEqual({ tickets: [], skipped: 0, backedUp: false });
    expect(storage.writes).toEqual([]);
  });

  it("loads valid data without writing anything", () => {
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify([valid]) });
    expect(loadTickets(storage).tickets).toEqual([valid]);
    expect(storage.writes).toEqual([]);
  });

  // Review finding: invalid records were filtered out and the filtered list
  // was written back on mount, so they vanished without a trace.
  it("reports skipped records and keeps the original raw value in a backup key", () => {
    const raw = JSON.stringify([valid, { id: "b", priority: "Urgent" }, valid]);
    const storage = memoryStorage({ [STORAGE_KEY]: raw });

    const result = loadTickets(storage);

    expect(result).toEqual({ tickets: [valid], skipped: 2, backedUp: true });
    expect(storage.data.get(BACKUP_KEY)).toBe(raw);
    // The main key is left untouched by loading.
    expect(storage.data.get(STORAGE_KEY)).toBe(raw);
    expect(storage.writes).toEqual([BACKUP_KEY]);
  });

  it.each([["not JSON", "{oops"], ["not an array", '{"id":"a"}']])(
    "backs up a value that is %s",
    (_label, raw) => {
      const storage = memoryStorage({ [STORAGE_KEY]: raw });
      expect(loadTickets(storage)).toEqual({ tickets: [], skipped: 1, backedUp: true });
      expect(storage.data.get(BACKUP_KEY)).toBe(raw);
    },
  );

  it("still reports skipped records when the backup cannot be written", () => {
    const storage = {
      getItem: () => "{oops",
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(loadTickets(storage)).toEqual({ tickets: [], skipped: 1, backedUp: false });
  });

  it("treats unavailable storage as empty", () => {
    const storage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => undefined,
    };
    expect(loadTickets(storage)).toEqual({ tickets: [], skipped: 0, backedUp: false });
  });
});

describe("isOnlyCopyAtRisk", () => {
  it("is true only when records were skipped and the backup failed", () => {
    expect(isOnlyCopyAtRisk({ tickets: [], skipped: 1, backedUp: false })).toBe(true);
    expect(isOnlyCopyAtRisk({ tickets: [], skipped: 1, backedUp: true })).toBe(false);
    expect(isOnlyCopyAtRisk({ tickets: [], skipped: 0, backedUp: false })).toBe(false);
  });
});

describe("saveTickets", () => {
  it("reports a failed write instead of throwing", () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(saveTickets(storage, [])).toBe(false);
  });

  it("round-trips through loadTickets", () => {
    const storage = memoryStorage();
    expect(saveTickets(storage, [valid as never])).toBe(true);
    expect(loadTickets(storage).tickets).toEqual([valid]);
  });
});
