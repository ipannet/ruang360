import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { sampleProperties } from "@/data/sample-properties";
import type { Availability } from "@/data/types";

// The action reads translations through next-intl's server API; here they come straight from the message files.
vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => {
    const root = (locale === "ms" ? ms : en) as Record<string, unknown>;
    return (key: string, params: Record<string, string | number> = {}) => {
      const value = [namespace, ...key.split(".")].reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], root);
      return String(value).replace(/\{(\w+)\}/g, (_, p: string) => String(params[p]));
    };
  },
}));

// One listing whose status each test sets.
let status: Availability = "available";
vi.mock("@/lib/data", () => ({
  getPropertyBySlug: async (slug: string) =>
    slug === sampleProperties[0].slug ? { ...sampleProperties[0], availability: status } : undefined,
}));

const { submitRequest } = await import("@/app/[locale]/properties/[slug]/actions");

const SLUG = sampleProperties[0].slug;

/** A date `days` after today in Malaysia. */
function malaysiaDate(days: number): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function form(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

const validFields = () => ({
  property: SLUG,
  locale: "en",
  name: "Aminah",
  slot0Date: malaysiaDate(2),
  slot0Window: "morning",
  consent: "on",
});

const text = (url: string) => new URL(url).searchParams.get("text")!;

describe("submitRequest (server action)", () => {
  beforeEach(() => {
    status = "available";
  });

  it("returns a WhatsApp link for a valid viewing request", async () => {
    const r = await submitRequest({ status: "idle" }, form(validFields()));
    expect(r.status).toBe("ready");
    if (r.status !== "ready") return;
    expect(r.whatsappUrl.startsWith("https://wa.me/60175821684?text=")).toBe(true);
    expect(text(r.whatsappUrl)).toContain(`Hi UmarAhsan, I would like to view ${sampleProperties[0].name.en}.`);
    expect(text(r.whatsappUrl)).toContain("Morning (09:00–12:00)");
  });

  it("writes the message in Malay on the Malay page", async () => {
    const r = await submitRequest({ status: "idle" }, form({ ...validFields(), locale: "ms" }));
    expect(r.status === "ready" && text(r.whatsappUrl)).toContain("Hai UmarAhsan, saya ingin meninjau");
  });

  it("returns field errors and the entered values when the form is invalid", async () => {
    const r = await submitRequest({ status: "idle" }, form({ ...validFields(), name: "", consent: "" }));
    expect(r).toMatchObject({ status: "error", errors: { name: "nameRequired", consent: "consentRequired" } });
    expect(r.status === "error" && r.values.slots[0].window).toBe("morning");
  });

  it("registers interest without time slots for pre-registration listings", async () => {
    status = "pre-registration";
    const r = await submitRequest({ status: "idle" }, form({ property: SLUG, locale: "en", name: "Aminah", consent: "on" }));
    expect(r.status).toBe("ready");
    if (r.status !== "ready") return;
    expect(text(r.whatsappUrl)).toContain("I would like to register my interest in");
    expect(text(r.whatsappUrl)).not.toContain("Preferred times");
  });

  it("takes no requests for sold or rented listings, unknown listings or unknown languages", async () => {
    for (const s of ["sold", "rented"] as const) {
      status = s;
      expect(await submitRequest({ status: "idle" }, form(validFields()))).toEqual({ status: "unavailable" });
    }
    status = "available";
    expect(await submitRequest({ status: "idle" }, form({ ...validFields(), property: "nope" }))).toEqual({ status: "unavailable" });
    expect(await submitRequest({ status: "idle" }, form({ ...validFields(), locale: "fr" }))).toEqual({ status: "unavailable" });
    const noFields = validFields() as Partial<ReturnType<typeof validFields>>;
    delete noFields.property;
    expect(await submitRequest({ status: "idle" }, form(noFields as Record<string, string>))).toEqual({ status: "unavailable" });
  });
});
