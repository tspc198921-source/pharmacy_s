import { describe, expect, it } from "vitest";
import { medicineSubtitle, searchFilter } from "@/lib/catalog-utils";

describe("searchFilter", () => {
  it("searches the name and the active ingredient", () => {
    expect(searchFilter("ibu")).toBe('name.ilike."%ibu%",active_ingredient.ilike."%ibu%"');
  });
  it("returns no filter for an empty search", () => {
    expect(searchFilter("   ")).toBe("");
  });
  it("keeps commas, parentheses and quotes inside the quoted value", () => {
    expect(searchFilter('a,b (c) "d"')).toBe('name.ilike."%a,b (c) \\"d\\"%",active_ingredient.ilike."%a,b (c) \\"d\\"%"');
  });
});

describe("medicineSubtitle", () => {
  it("joins active ingredient and strength", () => {
    expect(medicineSubtitle({ active_ingredient: "Paracetamol", strength: "500 mg" })).toBe("Paracetamol 500 mg");
  });
  it("skips missing values", () => {
    expect(medicineSubtitle({ active_ingredient: null, strength: "500 mg" })).toBe("500 mg");
    expect(medicineSubtitle({ active_ingredient: null, strength: null })).toBe("");
  });
});
