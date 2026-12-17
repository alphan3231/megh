import { CacheOptions } from "../core/interfaces";
import { LazyRedis } from "../messaging/redis-client";
import { internalLogger } from "./internal-logger";

const logger = internalLogger("cache");

type Provider = "memory" | "redis";

type MemoryEntry = {
  value: unknown;
  /** Epoch ms after which the entry is gone; `Infinity` for no expiry. */
  expiresAt: number;
};

export type CacheManagerOptions = Partial<CacheOptions> & {
  /** How often the in-memory store sweeps expired entries, in ms. Default 60s. */
  sweepIntervalMs?: number;
};

const DEFAULT_SWEEP_MS = 60_000;

/** The most entries an in-memory store keeps by default. */
export const DEFAULT_CACHE_MAX_ENTRIES = 10_000;

/**
 * Key/value cache with tag invalidation, backed by memory or Redis.
 *
 * `CacheManager.configure()` sets the defaults (provider, Redis connection) that
 * new instances pick up; each instance owns its own in-memory store.
 *
 * TTLs are in seconds. A TTL of `0` or less stores the value without expiry.
 * Expired in-memory entries are dropped lazily on read and by a periodic,
 * `unref`'d sweep. The in-memory store also holds at most `maxEntries`
 * (default 10000): past it, the least recently used entry is dropped, so keys
 * built from user input can't grow memory without bound.
 */
export class CacheManager {
  private static defaults: CacheManagerOptions = { provider: "memory" };
  private static sharedRedis: LazyRedis | null = null;
  /** Instances holding a sweep timer or a Redis client they created. */
  private static readonly instances = new Set<CacheManager>();

  private readonly provider: Provider;
  private readonly redis: LazyRedis | null;
  private readonly sweepIntervalMs: number;
  private readonly maxEntries: number;
  /** In least-recently-used order: the first entry is evicted first. */
  private readonly store = new Map<string, MemoryEntry>();
  private readonly tagsMap = new Map<string, Set<string>>();
  /** The tags of each key, so removing a key doesn't scan every tag. */
  private readonly keyTags = new Map<string, Set<string>>();
  private sweepTimer: ReturnType<typeof setInterval> | null = null;
  private ownsRedis = false;

  /** Set the defaults for instances created afterwards. */
  static configure(options?: CacheManagerOptions) {
    CacheManager.defaults = {
      ...options,
      provider: options?.provider ?? "memory",
    };

    // A connection from an earlier configure() is replaced, not leaked.
    void CacheManager.sharedRedis?.close();
    CacheManager.sharedRedis =
      CacheManager.defaults.provider === "redis"
        ? createRedis(options?.redis)
        : null;
  }

  /**
   * Stop every instance's sweep timer, clear their stores, and close the
   * Redis connection opened by `configure()`.
   */
  static async close(): Promise<void> {
    await Promise.all(
      [...CacheManager.instances].map((instance) => instance.close()),
    );
    CacheManager.instances.clear();

    const redis = CacheManager.sharedRedis;
    CacheManager.sharedRedis = null;
    CacheManager.defaults = { provider: "memory" };

    await redis?.close();
  }

  constructor(options?: CacheManagerOptions) {
    const opts = options ?? CacheManager.defaults;
    this.provider = opts.provider ?? "memory";
    this.sweepIntervalMs =
      opts.sweepIntervalMs ??
      CacheManager.defaults.sweepIntervalMs ??
      DEFAULT_SWEEP_MS;
    this.maxEntries = validMaxEntries(
      opts.maxEntries ??
        CacheManager.defaults.maxEntries ??
        DEFAULT_CACHE_MAX_ENTRIES,
    );

    if (this.provider !== "redis") {
      this.redis = null;
    } else if (!options && CacheManager.sharedRedis) {
      this.redis = CacheManager.sharedRedis;
    } else {
      this.redis = createRedis(opts.redis);
      this.ownsRedis = true;
      CacheManager.instances.add(this);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.redis) {
      const val = await (await this.redis.get()).get(key);
      return val == null ? null : (JSON.parse(val) as T);
    }

    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.removeKey(key);
      return null;
    }
    // Most recently used: move it to the end of the eviction order.
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  async set<T>(
    key: string,
    value: T,
    ttl = 3600,
    tags: string[] = [],
  ): Promise<void> {
    const ttlSeconds = Number.isFinite(ttl) && ttl > 0 ? Math.ceil(ttl) : 0;

    if (this.redis) {
      await this.setRedis(await this.redis.get(), key, value, ttlSeconds, tags);
      return;
    }

    // A new value replaces the old one and its tags.
    this.removeKey(key);
    this.store.set(key, {
      value,
      expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : Infinity,
    });

    if (tags.length > 0) {
      this.keyTags.set(key, new Set(tags));
      for (const tag of tags) {
        let keys = this.tagsMap.get(tag);
        if (!keys) {
          keys = new Set();
          this.tagsMap.set(tag, keys);
        }
        keys.add(key);
      }
    }

    this.evict();

    if (ttlSeconds > 0) this.startSweep();
  }

  async delete(key: string): Promise<void> {
    if (this.redis) {
      await (await this.redis.get()).del(key);
      return;
    }
    this.removeKey(key);
  }

  async invalidateTags(tags: string | string[]): Promise<void> {
    const list = Array.isArray(tags) ? tags : [tags];

    if (this.redis) {
      const client = await this.redis.get();
      const multi = client.multi();
      for (const tag of list) {
        const tagKey = `tag:${tag}`;
        const keys: string[] = await client.sMembers(tagKey);
        if (keys.length) multi.del(keys);
        multi.del(tagKey);
      }
      await multi.exec();
      return;
    }

    for (const tag of list) {
      const keys = this.tagsMap.get(tag);
      if (!keys) continue;
      for (const key of [...keys]) this.removeKey(key);
      this.tagsMap.delete(tag);
    }
  }

  /** Remove expired in-memory entries now. Returns how many were removed. */
  sweep(): number {
    const now = Date.now();
    let removed = 0;
    for (const [key, entry] of this.store) {
      if (entry.expiresAt <= now) {
        this.removeKey(key);
        removed++;
      }
    }
    if (!this.hasExpiringEntries()) this.stopSweep();
    return removed;
  }

  /**
   * Stop this instance's sweep timer, drop its in-memory entries, and quit its
   * Redis client if the instance created it.
   */
  async close(): Promise<void> {
    this.stopSweep();
    this.store.clear();
    this.tagsMap.clear();
    this.keyTags.clear();
    CacheManager.instances.delete(this);
    if (this.redis && this.ownsRedis) {
      this.ownsRedis = false;
      await this.redis.close();
    }
  }

  // ── Internals ─────────────────────────────────────────────────────────────

  private async setRedis(
    redis: any,
    key: string,
    value: unknown,
    ttlSeconds: number,
    tags: string[],
  ) {
    const multi = redis.multi();
    if (ttlSeconds > 0)
      multi.set(key, JSON.stringify(value), { EX: ttlSeconds });
    else multi.set(key, JSON.stringify(value));

    const tagKeys = tags.map((t) => `tag:${t}`);
    for (const tagKey of tagKeys) {
      multi.exists(tagKey);
      multi.sAdd(tagKey, key);
      multi.ttl(tagKey);
    }
    // node-redis returns each reply as is (ioredis wrapped them as [err, value]).
    const results: unknown[] = (await multi.exec()) ?? [];

    // A tag set lives at least as long as its longest-lived member, so it
    // never outlives its keys forever: extend its TTL, never shorten it. A
    // member with no expiry makes the tag set persistent.
    const expire = redis.multi();
    let pending = 0;
    tagKeys.forEach((tagKey, i) => {
      const base = 1 + i * 3;
      const existed = Number(results[base]) > 0;
      const currentTtl = Number(results[base + 2]);

      if (ttlSeconds <= 0) {
        if (currentTtl !== -1) {
          expire.persist(tagKey);
          pending++;
        }
        return;
      }
      // Existing persistent set: some member never expires, keep it.
      if (existed && currentTtl === -1) return;
      if (currentTtl < ttlSeconds) {
        expire.expire(tagKey, ttlSeconds);
        pending++;
      }
    });
    if (pending > 0) await expire.exec();
  }

  /** The number of entries in the in-memory store, expired ones included. */
  get size(): number {
    return this.store.size;
  }

  private removeKey(key: string) {
    this.store.delete(key);
    const tags = this.keyTags.get(key);
    if (!tags) return;
    this.keyTags.delete(key);
    for (const tag of tags) {
      const keys = this.tagsMap.get(tag);
      if (keys?.delete(key) && keys.size === 0) this.tagsMap.delete(tag);
    }
  }

  /**
   * Drop the least recently used entries past `maxEntries`. Constant work per
   * `set()`: expired entries go on read and in the periodic sweep, not here.
   */
  private evict() {
    if (this.store.size <= this.maxEntries) return;
    for (const key of this.store.keys()) {
      if (this.store.size <= this.maxEntries) break;
      this.removeKey(key);
    }
  }

  private hasExpiringEntries(): boolean {
    for (const entry of this.store.values()) {
      if (entry.expiresAt !== Infinity) return true;
    }
    return false;
  }

  private startSweep() {
    if (this.sweepTimer || this.sweepIntervalMs <= 0) return;
    this.sweepTimer = setInterval(() => this.sweep(), this.sweepIntervalMs);
    this.sweepTimer.unref?.();
    // Tracked only while it holds a resource, so CacheManager.close() can
    // release it without the registry keeping idle instances alive.
    CacheManager.instances.add(this);
  }

  private stopSweep() {
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
    if (!this.ownsRedis) CacheManager.instances.delete(this);
  }
}

function validMaxEntries(value: number): number {
  if (value === Infinity || (Number.isSafeInteger(value) && value >= 1)) {
    return value;
  }
  throw new RangeError(
    `Cache maxEntries must be a positive integer or Infinity, got ${value}.`,
  );
}

function createRedis(options?: CacheOptions["redis"]): LazyRedis {
  return new LazyRedis(options ?? {}, (err) =>
    logger.error({ err }, "Cache Redis connection error"),
  );
}
