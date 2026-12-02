import type { FloorPlan, Property, PropertyPhoto, RoomInfo } from "./types";

/**
 * SAMPLE DATA for development. None of these are real properties and none of
 * the measurements are verified. Do not present them as real listings.
 */

const photos = (n: number, en: string, ms: string): PropertyPhoto[] =>
  Array.from({ length: n }, (_, i) => ({
    alt: { en: `${en} ${i + 1}`, ms: `${ms} ${i + 1}` },
  }));

const plans = (floors: number): FloorPlan[] =>
  Array.from({ length: floors }, (_, i) => ({
    floorId: `floor-${i}`,
    label: i === 0 ? { en: "Ground floor", ms: "Tingkat bawah" } : { en: `Floor ${i}`, ms: `Tingkat ${i}` },
  }));

const terraceRooms: RoomInfo[] = [
  { id: "living", floorId: "floor-0", type: "living", name: { en: "Living room", ms: "Ruang tamu" } },
  { id: "dining", floorId: "floor-0", type: "dining", name: { en: "Dining area", ms: "Ruang makan" } },
  { id: "kitchen", floorId: "floor-0", type: "kitchen", name: { en: "Kitchen", ms: "Dapur" } },
  { id: "bath-ground", floorId: "floor-0", type: "bathroom", name: { en: "Common bathroom", ms: "Bilik air bersama" } },
  { id: "utility", floorId: "floor-0", type: "utility", name: { en: "Utility area", ms: "Ruang utiliti" } },
  { id: "master", floorId: "floor-1", type: "bedroom", name: { en: "Master bedroom", ms: "Bilik tidur utama" } },
  { id: "bed-2", floorId: "floor-1", type: "bedroom", name: { en: "Bedroom 2", ms: "Bilik tidur 2" } },
  { id: "bed-3", floorId: "floor-1", type: "bedroom", name: { en: "Bedroom 3", ms: "Bilik tidur 3" } },
  { id: "bath-master", floorId: "floor-1", type: "bathroom", name: { en: "Master bathroom", ms: "Bilik air utama" } },
  { id: "bath-upper", floorId: "floor-1", type: "bathroom", name: { en: "Upper bathroom", ms: "Bilik air atas" } },
];

export const sampleProperties: Property[] = [
  {
    id: "sample-001",
    slug: "sample-double-storey-terrace",
    name: { en: "Sample Double-Storey Terrace", ms: "Contoh Teres Dua Tingkat" },
    isSample: true,
    location: { area: "Sample Garden", city: "Shah Alam", state: "Selangor" },
    priceMYR: 650000,
    type: "terrace",
    tenure: "freehold",
    landArea: { value: 1650, unit: "sqft", verified: false },
    builtUpArea: { value: 1900, unit: "sqft", verified: false },
    bedrooms: 3,
    bathrooms: 3,
    floors: 2,
    description: {
      en: "An illustrative modern double-storey terrace house used to demonstrate the platform. Living, dining and kitchen are on the ground floor, with three bedrooms upstairs. This is sample content, not a real property.",
      ms: "Rumah teres dua tingkat moden sebagai ilustrasi untuk menunjukkan platform ini. Ruang tamu, ruang makan dan dapur di tingkat bawah, dengan tiga bilik tidur di tingkat atas. Ini kandungan contoh, bukan hartanah sebenar.",
    },
    photos: photos(6, "Sample photo", "Contoh foto"),
    floorPlans: plans(2),
    modelSpecId: "sample-terrace-v1",
    rooms: terraceRooms,
    amenities: [
      { name: { en: "Sample primary school", ms: "Contoh sekolah rendah" }, category: "education", distanceKm: 1.2, verified: false },
      { name: { en: "Sample shopping mall", ms: "Contoh pusat membeli-belah" }, category: "shopping", distanceKm: 3.5, verified: false },
      { name: { en: "Sample train station", ms: "Contoh stesen kereta api" }, category: "transport", distanceKm: 4, verified: false },
      { name: { en: "Sample clinic", ms: "Contoh klinik" }, category: "health", distanceKm: 1.8, verified: false },
    ],
    availability: "available",
  },
  {
    id: "sample-002",
    slug: "sample-semi-detached-family-home",
    name: { en: "Sample Semi-Detached Family Home", ms: "Contoh Rumah Berkembar Keluarga" },
    isSample: true,
    location: { area: "Sample Heights", city: "Seremban", state: "Negeri Sembilan" },
    priceMYR: 980000,
    type: "semi-detached",
    tenure: "freehold",
    landArea: { value: 3200, unit: "sqft", verified: false },
    builtUpArea: { value: 2800, unit: "sqft", verified: false },
    bedrooms: 4,
    bathrooms: 4,
    floors: 2,
    description: {
      en: "Sample listing for a larger semi-detached home with a garden. Placeholder content only; no real property is described.",
      ms: "Penyenaraian contoh bagi rumah berkembar yang lebih besar dengan taman. Kandungan ruang letak sahaja; tiada hartanah sebenar diterangkan.",
    },
    photos: photos(4, "Sample photo", "Contoh foto"),
    floorPlans: plans(2),
    rooms: [],
    amenities: [
      { name: { en: "Sample international school", ms: "Contoh sekolah antarabangsa" }, category: "education", distanceKm: 2.1, verified: false },
      { name: { en: "Sample park", ms: "Contoh taman rekreasi" }, category: "recreation", distanceKm: 0.8, verified: false },
    ],
    availability: "under-offer",
  },
  {
    id: "sample-003",
    slug: "sample-condominium-unit",
    name: { en: "Sample Condominium Unit", ms: "Contoh Unit Kondominium" },
    isSample: true,
    location: { area: "Sample City Centre", city: "Kuala Lumpur", state: "Wilayah Persekutuan" },
    priceMYR: 480000,
    type: "condominium",
    tenure: "leasehold",
    builtUpArea: { value: 950, unit: "sqft", verified: false },
    bedrooms: 2,
    bathrooms: 2,
    floors: 1,
    description: {
      en: "Sample condominium listing used to test filters and layouts. Not a real unit.",
      ms: "Penyenaraian kondominium contoh untuk menguji penapis dan susun atur. Bukan unit sebenar.",
    },
    photos: photos(3, "Sample photo", "Contoh foto"),
    floorPlans: plans(1),
    rooms: [],
    amenities: [
      { name: { en: "Sample LRT station", ms: "Contoh stesen LRT" }, category: "transport", distanceKm: 0.4, verified: false },
      { name: { en: "Sample food court", ms: "Contoh medan selera" }, category: "food", distanceKm: 0.3, verified: false },
    ],
    availability: "available",
  },
];
