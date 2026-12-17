import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { Model, defineFactory, hasMany } from "./index";

/**
 * GHSA-qfm8-h2hm-hwcj: `fill(req.body)` and `create(req.body)` must not let a
 * client set columns the app doesn't allow.
 */

class Vendor extends Model {
  static readonly table = "vendors";
  declare id: number;
  declare name: string;
  products = hasMany(() => Product, "vendor_id");
}

/** An owner column the client must never choose. */
class Product extends Model {
  static readonly table = "products";
  static readonly timestamps = true;
  static readonly softDeletes = true;
  static readonly guarded = ["vendor_id"];
  declare id: number;
  declare name: string;
  declare price: number;
  declare vendor_id: number;
  declare created_at: Date;
  declare updated_at: Date;
  declare deleted_at: Date | null;
}

/** Only the listed columns. */
class Review extends Model {
  static readonly table = "reviews";
  static readonly fillable = ["body", "rating"];
  declare id: number;
  declare body: string;
  declare rating: number;
  declare approved: number;
}

/** Neither list: only the keys are guarded, by fill(). */
class Note extends Model {
  static readonly table = "notes";
  declare id: number;
  declare body: string;
}

let db: Kysely<any>;

beforeAll(async () => {
  db = new Kysely<any>({ dialect: new SqliteDialect({ database: new Database(":memory:") }) });
  await sql`create table vendors (id integer primary key autoincrement, name text)`.execute(db);
  await sql`create table products (id integer primary key autoincrement, name text, price integer, vendor_id integer, created_at text, updated_at text, deleted_at text)`.execute(db);
  await sql`create table reviews (id integer primary key autoincrement, body text, rating integer, approved integer default 0)`.execute(db);
  await sql`create table notes (id integer primary key autoincrement, body text)`.execute(db);
  Model.useConnection(db);
});

beforeEach(async () => {
  for (const t of ["vendors", "products", "reviews", "notes"]) await sql.raw(`delete from ${t}`).execute(db);
  await sql`delete from sqlite_sequence`.execute(db);
  await Vendor.forceCreate({ id: 1, name: "mine" } as any);
  await Vendor.forceCreate({ id: 2, name: "victim" } as any);
});

afterAll(() => db.destroy());

describe("guarded", () => {
  it("create(body) drops a guarded owner column", async () => {
    const body = { name: "pen", price: 3, vendor_id: 2 };
    const product = await Product.create(body as any);
    expect((await Product.find(product.id))!.vendor_id).toBeNull();
  });

  it("forceCreate sets it: the owner comes from the server", async () => {
    const product = await Product.forceCreate({ name: "pen", price: 3, vendor_id: 1 } as any);
    expect((await Product.find(product.id))!.vendor_id).toBe(1);
  });

  it("fill(body) can't move a row to another owner, backdate it or undelete it", async () => {
    const product = await Product.forceCreate({ name: "pen", price: 3, vendor_id: 1 } as any);
    const created = (await Product.find(product.id))!.created_at;
    const body = {
      id: 999,
      price: 5,
      vendor_id: 2,
      created_at: "2000-01-01 00:00:00",
      updated_at: "2000-01-01 00:00:00",
      deleted_at: "2000-01-01 00:00:00",
    };
    await product.fill(body as any).save();

    const fresh = (await Product.find(product.id))!;
    expect(fresh.price).toBe(5);
    expect(fresh.vendor_id).toBe(1);
    expect(fresh.deleted_at).toBeNull();
    expect(fresh.created_at).toEqual(created);
    expect(await Product.find(999)).toBeUndefined();
  });

  it("forceFill sets guarded columns", async () => {
    const product = await Product.forceCreate({ name: "pen", price: 3, vendor_id: 1 } as any);
    await product.forceFill({ vendor_id: 2 } as any).save();
    expect((await Product.find(product.id))!.vendor_id).toBe(2);
  });

  it("a relation's create() still sets its foreign key", async () => {
    const vendor = (await Vendor.find(1))!;
    const product = await vendor.related("products").create({ name: "pen", price: 3, vendor_id: 2 } as any);
    expect((await Product.find(product.id))!.vendor_id).toBe(1);
  });

  it("firstOrCreate / updateOrCreate guard the values, not the lookup", async () => {
    const made = await Product.firstOrCreate({ vendor_id: 1, name: "cup" } as any, { price: 2, vendor_id: 2 } as any);
    expect((await Product.find(made.id))!.vendor_id).toBe(1);
    const updated = await Product.updateOrCreate({ vendor_id: 1, name: "cup" } as any, { price: 7, vendor_id: 2 } as any);
    expect(updated.id).toBe(made.id);
    const fresh = (await Product.find(made.id))!;
    expect(fresh.price).toBe(7);
    expect(fresh.vendor_id).toBe(1);
  });
});

describe("fillable", () => {
  it("create(body) only assigns the listed columns", async () => {
    const review = await Review.create({ body: "great", rating: 5, approved: 1, id: 50 } as any);
    const fresh = (await Review.find(review.id))!;
    expect(fresh).toMatchObject({ body: "great", rating: 5, approved: 0 });
    expect(review.id).not.toBe(50);
  });

  it("fill(body) only assigns the listed columns", async () => {
    const review = await Review.create({ body: "ok", rating: 3 } as any);
    await review.fill({ rating: 4, approved: 1 } as any).save();
    expect((await Review.find(review.id))!).toMatchObject({ rating: 4, approved: 0 });
  });
});

describe("neither list", () => {
  it("create() assigns everything, so seeders can set ids", async () => {
    const note = await Note.create({ id: 42, body: "x" } as any);
    expect(note.id).toBe(42);
  });

  it("fill() still guards the primary key", async () => {
    const note = new Note().fill({ id: 77, body: "x" } as any);
    await note.save();
    expect(note.id).not.toBe(77);
    expect((await Note.find(note.id))!.body).toBe("x");
  });
});

describe("factories", () => {
  it("set guarded and non-fillable columns: factory values are the test's own", async () => {
    const products = defineFactory(Product, () => ({ name: "pen", price: 1, vendor_id: 2 }) as any);
    const product = await products.create();
    expect((await Product.find(product.id))!.vendor_id).toBe(2);
    const reviews = defineFactory(Review, () => ({ body: "b", rating: 1, approved: 1 }) as any);
    expect((await reviews.make()).approved).toBe(1);
  });
});
