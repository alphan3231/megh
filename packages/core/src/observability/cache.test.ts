import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CacheManager, DEFAULT_CACHE_MAX_ENTRIES } from "./cache";

describe("CacheManager (in-memory)", () => {
  let cache: CacheManager;

  beforeEach(() => {
    cache = new CacheManager();
  });

  it("should set and get a value", async () => {
    await cache.set("foo", "bar");
    const result = await cache.get("foo");
    expect(result).toBe("bar");
  });

  it("should return null for missing key", async () => {
    const result = await cache.get("missing");
    expect(result).toBeNull();
  });

  it("should delete a key", async () => {
    await cache.set("foo", "bar");
    await cache.delete("foo");
    const result = await cache.get("foo");
    expect(result).toBeNull();
  });

  it("should associate keys with tags and invalidate by tag", async () => {
    await cache.set("a", 1, 500, ["tag1"]);
    await cache.set("b", 2, 500, ["tag1", "tag2"]);
    await cache.set("c", 3, 500, ["tag2"]);
    await cache.invalidateTags("tag1");
    expect(await cache.get("a")).toBeNull();
    expect(await cache.get("b")).toBeNull();
    expect(await cache.get("c")).toBe(3);
  });

  it("should not fail when invalidating a non-existent tag", async () => {
    await cache.set("keep", "value");
    await expect(cache.invalidateTags("nope")).resolves.not.toThrow();
    expect(await cache.get("keep")).toBe("value");
  });
});

// GHSA-pm58-pqp2-jx66: keys built from user input must not grow memory without bound.
describe("CacheManager (in-memory) entry limit", () => {
  afterEach(() => CacheManager.close());

  it("keeps at most 10000 entries by default", async () => {
    const cache = new CacheManager({ provider: "memory" });
    for (let i = 0; i < 12_000; i++) await cache.set(`search:${i}`, i);
    expect(cache.size).toBe(DEFAULT_CACHE_MAX_ENTRIES);
    expect(await cache.get("search:0")).toBeNull();
    expect(await cache.get("search:11999")).toBe(11999);
  });

  it("drops the least recently used entry first", async () => {
    const cache = new CacheManager({ provider: "memory", maxEntries: 3 });
    await cache.set("a", 1);
    await cache.set("b", 2);
    await cache.set("c", 3);
    await cache.get("a"); // a is now the most recently used
    await cache.set("d", 4);
    expect(await cache.get("b")).toBeNull();
    expect(await cache.get("a")).toBe(1);
    expect(await cache.get("c")).toBe(3);
    expect(await cache.get("d")).toBe(4);
  });

  it("overwriting a key doesn't count twice", async () => {
    const cache = new CacheManager({ provider: "memory", maxEntries: 2 });
    await cache.set("a", 1);
    await cache.set("a", 2);
    await cache.set("b", 3);
    expect(cache.size).toBe(2);
    expect(await cache.get("a")).toBe(2);
  });

  it("forgets an evicted key's tags", async () => {
    const cache = new CacheManager({ provider: "memory", maxEntries: 2 });
    await cache.set("a", 1, 60, ["products"]);
    await cache.set("b", 2, 60, ["products"]);
    await cache.set("c", 3, 60, ["other"]);
    expect((cache as any).tagsMap.get("products")).toEqual(new Set(["b"]));
    await cache.invalidateTags("products");
    expect(await cache.get("b")).toBeNull();
    expect(await cache.get("c")).toBe(3);
  });

  it("invalidating a tag also removes its keys from other tags", async () => {
    const cache = new CacheManager({ provider: "memory" });
    await cache.set("a", 1, 60, ["x", "y"]);
    await cache.invalidateTags("x");
    expect((cache as any).tagsMap.has("y")).toBe(false);
    expect((cache as any).keyTags.size).toBe(0);
  });

  it("replacing a value replaces its tags", async () => {
    const cache = new CacheManager({ provider: "memory" });
    await cache.set("a", 1, 60, ["old"]);
    await cache.set("a", 2, 60, ["new"]);
    await cache.invalidateTags("old");
    expect(await cache.get("a")).toBe(2);
    await cache.invalidateTags("new");
    expect(await cache.get("a")).toBeNull();
  });

  it("takes maxEntries from configure()", async () => {
    CacheManager.configure({ provider: "memory", maxEntries: 5 });
    const cache = new CacheManager();
    for (let i = 0; i < 10; i++) await cache.set(`k${i}`, i);
    expect(cache.size).toBe(5);
  });

  it("allows no limit with Infinity, and rejects nonsense", () => {
    expect(
      () => new CacheManager({ provider: "memory", maxEntries: Infinity }),
    ).not.toThrow();
    for (const maxEntries of [0, -1, 1.5, NaN]) {
      expect(
        () => new CacheManager({ provider: "memory", maxEntries }),
      ).toThrow(RangeError);
    }
  });

  it("a write at the limit stays cheap", async () => {
    const cache = new CacheManager({ provider: "memory", maxEntries: 10_000 });
    for (let i = 0; i < 10_000; i++) await cache.set(`k${i}`, i, 60);
    const start = performance.now();
    for (let i = 0; i < 5_000; i++) await cache.set(`n${i}`, i, 60);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
