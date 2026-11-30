import type { Product } from "./types";

/** "Paracetamol 500 mg" style line; empty string when neither value is set. */
export function medicineSubtitle(p: Pick<Product, "active_ingredient" | "strength">): string {
  return [p.active_ingredient, p.strength].map((v) => v?.trim()).filter(Boolean).join(" ");
}

/**
 * PostgREST `or` filter matching the search text in the product name OR the active ingredient.
 * The value is double-quoted so commas, dots and parentheses in the search text cannot break the filter.
 */
export function searchFilter(q: string): string {
  const term = q.trim().replace(/\\/g, "").replace(/"/g, '\\"');
  if (!term) return "";
  return `name.ilike."%${term}%",active_ingredient.ilike."%${term}%"`;
}
