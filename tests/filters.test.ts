import { describe, expect, it } from "vitest";
import { sampleProperties } from "@/data/sample-properties";
import { applyFilters, parseFilters, serializeFilters } from "@/lib/filters";

describe("parseFilters", () => {
  it("returns defaults for empty params", () => {
    expect(parseFilters({})).toEqual({
      type: undefined,
      availability: undefined,
      minBedrooms: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      sort: "newest",
    });
  });

  it("ignores invalid and malicious values", () => {
    const f = parseFilters({ type: "castle", availability: "x", beds: "-3", min: "abc", max: "NaN", sort: "evil" });
    expect(f.type).toBeUndefined();
    expect(f.availability).toBeUndefined();
    expect(f.minBedrooms).toBeUndefined();
    expect(f.minPrice).toBeUndefined();
    expect(f.maxPrice).toBeUndefined();
    expect(f.sort).toBe("newest");
  });

  it("uses the first value of repeated params", () => {
    expect(parseFilters({ type: ["terrace", "detached"] }).type).toBe("terrace");
  });
});

describe("serializeFilters", () => {
  it("round-trips through parseFilters", () => {
    const original = parseFilters({ type: "terrace", beds: "3", min: "400000", max: "900000", availability: "available", sort: "price-desc" });
    const params = Object.fromEntries(serializeFilters(original));
    expect(parseFilters(params)).toEqual(original);
  });

  it("omits defaults", () => {
    expect(serializeFilters(parseFilters({})).toString()).toBe("");
  });
});

describe("applyFilters", () => {
  const base = parseFilters({});

  it("returns everything with no filters", () => {
    expect(applyFilters(sampleProperties, base)).toHaveLength(sampleProperties.length);
  });

  it("filters by type", () => {
    const r = applyFilters(sampleProperties, { ...base, type: "condominium" });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.type === "condominium")).toBe(true);
  });

  it("filters by minimum bedrooms", () => {
    const r = applyFilters(sampleProperties, { ...base, minBedrooms: 4 });
    expect(r.every((p) => p.bedrooms >= 4)).toBe(true);
    expect(r.length).toBeLessThan(sampleProperties.length);
  });

  it("filters by availability", () => {
    const r = applyFilters(sampleProperties, { ...base, availability: "under-offer" });
    expect(r.every((p) => p.availability === "under-offer")).toBe(true);
  });

  it("filters by price range inclusively", () => {
    const r = applyFilters(sampleProperties, { ...base, minPrice: 480000, maxPrice: 650000 });
    expect(r.map((p) => p.priceMYR).sort()).toEqual([480000, 650000]);
  });

  it("sorts by price", () => {
    const asc = applyFilters(sampleProperties, { ...base, sort: "price-asc" }).map((p) => p.priceMYR);
    const desc = applyFilters(sampleProperties, { ...base, sort: "price-desc" }).map((p) => p.priceMYR);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    expect(desc).toEqual([...asc].reverse());
  });

  it("does not mutate the input", () => {
    const copy = [...sampleProperties];
    applyFilters(sampleProperties, { ...base, sort: "price-desc" });
    expect(sampleProperties).toEqual(copy);
  });

  it("returns an empty list when nothing matches", () => {
    expect(applyFilters(sampleProperties, { ...base, minPrice: 99_000_000 })).toEqual([]);
  });
});
