import { describe, expect, it } from "vitest";
import { agent } from "@/data/agent";
import { sampleProperties } from "@/data/sample-properties";
import { contactLinks } from "@/lib/contact";
import { formatArea, formatMYR } from "@/lib/format";
import en from "../messages/en.json";
import ms from "../messages/ms.json";

function keys(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("sample data integrity", () => {
  it("has unique ids and slugs", () => {
    expect(new Set(sampleProperties.map((p) => p.id)).size).toBe(sampleProperties.length);
    expect(new Set(sampleProperties.map((p) => p.slug)).size).toBe(sampleProperties.length);
  });

  it("slugs are URL safe", () => {
    for (const p of sampleProperties) expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("marks every sample property as sample and never verifies measurements", () => {
    for (const p of sampleProperties) {
      expect(p.isSample).toBe(true);
      for (const m of [p.landArea, p.builtUpArea]) if (m) expect(m.verified).toBe(false);
      for (const a of p.amenities) expect(a.verified).toBe(false);
    }
  });

  it("has text in both languages", () => {
    for (const p of sampleProperties) {
      for (const text of [p.name, p.description, ...p.photos.map((x) => x.alt)]) {
        expect(text.en.trim()).not.toBe("");
        expect(text.ms.trim()).not.toBe("");
      }
    }
  });

  it("room floors exist in the floor plans", () => {
    for (const p of sampleProperties) {
      const floorIds = new Set(p.floorPlans.map((f) => f.floorId));
      for (const r of p.rooms) expect(floorIds.has(r.floorId)).toBe(true);
    }
  });

  it("floor plan count matches floors", () => {
    for (const p of sampleProperties) expect(p.floorPlans).toHaveLength(p.floors);
  });
});

describe("agent", () => {
  it("is the real agent with phone and WhatsApp, and no email", () => {
    expect(agent.isPlaceholder).toBe(false);
    expect(contactLinks(agent)).toEqual({
      tel: "tel:+60175821684",
      whatsapp: "https://wa.me/60175821684",
      mailto: undefined,
    });
  });
});

describe("contactLinks", () => {
  it("builds links only from provided details", () => {
    const links = contactLinks(
      { name: "A", isPlaceholder: false, phone: "+60 12-345 6789", whatsapp: "60123456789", email: "a@example.com" },
      "Hi there",
    );
    expect(links.tel).toBe("tel:+60123456789");
    expect(links.whatsapp).toBe("https://wa.me/60123456789?text=Hi%20there");
    expect(links.mailto).toBe("mailto:a@example.com");
  });
});

describe("formatters", () => {
  it("formats MYR without decimals", () => {
    expect(formatMYR(650000, "en")).toMatch(/RM/);
    expect(formatMYR(650000, "en")).toMatch(/650,000/);
  });

  it("formats areas with unit", () => {
    expect(formatArea({ value: 1900, unit: "sqft", verified: false }, "en")).toMatch(/1,900 sq ft/);
    expect(formatArea({ value: 90, unit: "sqm", verified: true }, "en")).toMatch(/90 m²/);
  });
});

describe("translations", () => {
  it("en and ms have identical keys", () => {
    expect(keys(ms).sort()).toEqual(keys(en).sort());
  });

  it("no empty strings", () => {
    const flat = (o: unknown): string[] =>
      typeof o === "string" ? [o] : Object.values(o as object).flatMap(flat);
    for (const s of [...flat(en), ...flat(ms)]) expect(s.trim()).not.toBe("");
  });
});
