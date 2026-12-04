export type LocaleCode = "en" | "ms";

/** Text available in every supported language. */
export type L10n = Record<LocaleCode, string>;

export type PropertyType =
  | "terrace"
  | "semi-detached"
  | "detached"
  | "condominium"
  | "townhouse";

/** "pre-registration": a project not yet built; buyers register interest instead of booking a viewing. */
export type Availability = "available" | "under-offer" | "pre-registration" | "sold" | "rented";

/** A measurement is only presented as fact when `verified` is true. */
export type Measured = {
  value: number;
  unit: "sqft" | "sqm";
  verified: boolean;
  source?: string;
};

export type PropertyPhoto = {
  /** Image path under /public. Absent means a labelled placeholder is shown. */
  src?: string;
  alt: L10n;
  caption?: L10n;
};

export type FloorPlan = {
  floorId: string;
  label: L10n;
  src?: string;
};

export type RoomInfo = {
  id: string;
  floorId: string;
  name: L10n;
  type: "living" | "dining" | "kitchen" | "bedroom" | "bathroom" | "utility" | "other";
  note?: L10n;
};

export type Amenity = {
  name: L10n;
  category: "education" | "shopping" | "transport" | "health" | "food" | "recreation";
  distanceKm?: number;
  verified: boolean;
};

export type AgentContact = {
  name: string;
  agencyName?: string;
  /** Registered Estate Agent number, shown only when provided. */
  renNumber?: string;
  phone?: string;
  /** Digits only with country code, e.g. 60123456789. */
  whatsapp?: string;
  email?: string;
  /** True while the details are placeholders. Forces a visible label. */
  isPlaceholder: boolean;
};

export type Property = {
  id: string;
  slug: string;
  name: L10n;
  /** Sample properties always show a visible Sample badge. */
  isSample: boolean;
  location: { area: string; city: string; state: string; postcode?: string };
  priceMYR: number;
  type: PropertyType;
  tenure?: "freehold" | "leasehold";
  landArea?: Measured;
  builtUpArea?: Measured;
  bedrooms: number;
  bathrooms: number;
  floors: number;
  description: L10n;
  photos: PropertyPhoto[];
  floorPlans: FloorPlan[];
  /** GLB URL (M4+). Absent means no imported model. */
  modelUrl?: string;
  /** Links to a PropertyModelSpec (M3+). */
  modelSpecId?: string;
  rooms: RoomInfo[];
  amenities: Amenity[];
  availability: Availability;
};
