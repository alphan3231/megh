import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_MAX_PER_PAGE,
  DEFAULT_PER_PAGE,
  normalizePageRequest,
  paginationLimits,
  setPaginationLimits,
} from "./pagination";
import { Collection } from "./collection";

afterEach(() =>
  setPaginationLimits({
    perPage: DEFAULT_PER_PAGE,
    maxPerPage: DEFAULT_MAX_PER_PAGE,
  }),
);

describe("normalizePageRequest limits", () => {
  it("uses the defaults when nothing is asked for", () => {
    expect(normalizePageRequest()).toEqual({ page: 1, perPage: 10, offset: 0 });
  });

  it("serves at most 100 items a page by default (?perPage=1000000)", () => {
    expect(normalizePageRequest({ perPage: 1_000_000 }).perPage).toBe(100);
    expect(normalizePageRequest({ perPage: "1000000" as any }).perPage).toBe(
      100,
    );
    expect(normalizePageRequest({ limit: 5000 }).perPage).toBe(100);
    expect(normalizePageRequest({ take: 5000 }).perPage).toBe(100);
  });

  it("treats Infinity, NaN and junk as the default page size", () => {
    for (const perPage of [Infinity, -Infinity, NaN, "abc", "1e400"] as any[]) {
      expect(normalizePageRequest({ perPage }).perPage).toBe(10);
    }
  });

  it("keeps page and offset finite and safe (?page=1e308)", () => {
    for (const page of [1e308, Infinity, "1e308", Number.MAX_VALUE] as any[]) {
      const r = normalizePageRequest({ page, perPage: 10 });
      expect(Number.isSafeInteger(r.page)).toBe(true);
      expect(Number.isSafeInteger(r.offset)).toBe(true);
    }
    expect(normalizePageRequest({ page: NaN }).page).toBe(1);
    expect(normalizePageRequest({ page: -Infinity }).page).toBe(1);
  });

  it("keeps a legacy skip finite", () => {
    const r = normalizePageRequest({ skip: Infinity as any, perPage: 10 });
    expect(r.page).toBe(1);
    expect(
      Number.isSafeInteger(
        normalizePageRequest({ skip: 1e300, perPage: 10 }).offset,
      ),
    ).toBe(true);
  });

  it("still serves ordinary requests unchanged", () => {
    expect(normalizePageRequest({ page: 3, perPage: 25 })).toEqual({
      page: 3,
      perPage: 25,
      offset: 50,
    });
    expect(normalizePageRequest({ page: 2, perPage: 100 })).toEqual({
      page: 2,
      perPage: 100,
      offset: 100,
    });
  });
});

describe("setPaginationLimits", () => {
  it("raises the cap and the default page size", () => {
    setPaginationLimits({ maxPerPage: 500, perPage: 50 });
    expect(paginationLimits()).toEqual({ perPage: 50, maxPerPage: 500 });
    expect(normalizePageRequest({ perPage: 400 }).perPage).toBe(400);
    expect(normalizePageRequest({ perPage: 9999 }).perPage).toBe(500);
    expect(normalizePageRequest().perPage).toBe(50);
  });

  it("lowers the cap", () => {
    setPaginationLimits({ maxPerPage: 20 });
    expect(normalizePageRequest({ perPage: 50 }).perPage).toBe(20);
  });

  it("rejects invalid limits and changes nothing", () => {
    expect(() => setPaginationLimits({ maxPerPage: 0 })).toThrow(RangeError);
    expect(() => setPaginationLimits({ maxPerPage: Infinity })).toThrow(
      RangeError,
    );
    expect(() => setPaginationLimits({ perPage: 1.5 })).toThrow(RangeError);
    expect(() => setPaginationLimits({ perPage: 200 })).toThrow(
      /can't be more than maxPerPage/,
    );
    expect(paginationLimits()).toEqual({
      perPage: DEFAULT_PER_PAGE,
      maxPerPage: DEFAULT_MAX_PER_PAGE,
    });
  });
});

describe("Collection.paginate with hostile input", () => {
  const items = Collection.from(
    Array.from({ length: 250 }, (_, i) => ({ id: i + 1 })),
  );

  it("caps the page size", () => {
    const page = items.paginate({ perPage: 1_000_000 });
    expect(page.data).toHaveLength(100);
    expect(page.meta).toMatchObject({ perPage: 100, total: 250, lastPage: 3 });
  });

  it("answers an absurd page with an empty page, not an error", () => {
    const page = items.paginate({ page: 1e308 as any, perPage: 10 });
    expect(page.data).toEqual([]);
    expect(Number.isSafeInteger(page.meta.page)).toBe(true);
  });
});
