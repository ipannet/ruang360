import type { Availability, Property, PropertyType } from "@/data/types";

export type SortKey = "newest" | "price-asc" | "price-desc";

export type ListingFilters = {
  type?: PropertyType;
  minBedrooms?: number;
  availability?: Availability;
  minPrice?: number;
  maxPrice?: number;
  sort: SortKey;
};

export const PROPERTY_TYPES: PropertyType[] = ["terrace", "semi-detached", "detached", "condominium", "townhouse"];
export const AVAILABILITIES: Availability[] = ["available", "under-offer", "pre-registration", "sold", "rented"];
export const SORT_KEYS: SortKey[] = ["newest", "price-asc", "price-desc"];

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const toNumber = (v: string | undefined): number | undefined => {
  if (v === undefined || v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Parses untrusted URL search params into a valid filter object. */
export function parseFilters(params: Params): ListingFilters {
  const type = first(params.type);
  const availability = first(params.availability);
  const sort = first(params.sort);
  const bedrooms = toNumber(first(params.beds));
  return {
    type: PROPERTY_TYPES.find((t) => t === type),
    availability: AVAILABILITIES.find((a) => a === availability),
    minBedrooms: bedrooms !== undefined ? Math.floor(bedrooms) : undefined,
    minPrice: toNumber(first(params.min)),
    maxPrice: toNumber(first(params.max)),
    sort: SORT_KEYS.find((s) => s === sort) ?? "newest",
  };
}

/** Serialises filters back to search params, omitting defaults. */
export function serializeFilters(f: ListingFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.type) p.set("type", f.type);
  if (f.availability) p.set("availability", f.availability);
  if (f.minBedrooms !== undefined) p.set("beds", String(f.minBedrooms));
  if (f.minPrice !== undefined) p.set("min", String(f.minPrice));
  if (f.maxPrice !== undefined) p.set("max", String(f.maxPrice));
  if (f.sort !== "newest") p.set("sort", f.sort);
  return p;
}

export function applyFilters(properties: Property[], f: ListingFilters): Property[] {
  const result = properties.filter(
    (p) =>
      (!f.type || p.type === f.type) &&
      (!f.availability || p.availability === f.availability) &&
      (f.minBedrooms === undefined || p.bedrooms >= f.minBedrooms) &&
      (f.minPrice === undefined || p.priceMYR >= f.minPrice) &&
      (f.maxPrice === undefined || p.priceMYR <= f.maxPrice),
  );
  if (f.sort === "price-asc") return [...result].sort((a, b) => a.priceMYR - b.priceMYR);
  if (f.sort === "price-desc") return [...result].sort((a, b) => b.priceMYR - a.priceMYR);
  return result; // "newest": source order, newest first in the data
}
