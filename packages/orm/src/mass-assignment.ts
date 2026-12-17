import { columnName } from "./naming";
import type { ModelClass } from "./types";

/** The model statics mass assignment reads. */
interface MassAssignmentConfig {
  readonly fillable: readonly string[] | null;
  readonly guarded: readonly string[];
  readonly primaryKey: string;
  readonly timestamps: boolean;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
  readonly softDeletes: boolean;
  readonly deletedAt: string;
}

/**
 * The part of `values` that `fill()` / `create()` may assign on `cls`:
 * only `fillable` columns when it is set, otherwise all but `guarded` ones
 * (and, with `guardKeys`, the primary key, timestamps and `deletedAt`).
 * Names may be given as properties or columns.
 */
export function massAssignable(
  cls: ModelClass,
  values: Record<string, unknown>,
  guardKeys: boolean,
): Record<string, unknown> {
  if (values == null || typeof values !== "object") return values;
  const model = cls as unknown as MassAssignmentConfig;
  const column = (name: string) => columnName(cls, name);
  if (model.fillable) {
    const allowed = new Set(model.fillable.map(column));
    return pick(values, (key) => allowed.has(column(key)));
  }
  const guarded = new Set(model.guarded.map(column));
  if (guardKeys) {
    guarded.add(column(model.primaryKey));
    if (model.timestamps) {
      if (model.createdAt) guarded.add(column(model.createdAt));
      if (model.updatedAt) guarded.add(column(model.updatedAt));
    }
    if (model.softDeletes) guarded.add(column(model.deletedAt));
  }
  if (guarded.size === 0) return values;
  return pick(values, (key) => !guarded.has(column(key)));
}

function pick(
  values: Record<string, unknown>,
  keep: (key: string) => boolean,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (keep(key)) out[key] = value;
  }
  return out;
}
