import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import ms from "../messages/ms.json";
import { agent } from "@/data/agent";
import { contactLinks } from "@/lib/contact";
import { enquiryKind } from "@/lib/enquiry";
import { AVAILABILITIES, parseFilters } from "@/lib/filters";

describe("WhatsApp enquiries", () => {
  it("invite a viewing on sale, interest in pre-registration, nothing once sold or rented", () => {
    expect(enquiryKind("available")).toBe("viewing");
    expect(enquiryKind("under-offer")).toBe("viewing");
    expect(enquiryKind("pre-registration")).toBe("interest");
    expect(enquiryKind("sold")).toBeNull();
    expect(enquiryKind("rented")).toBeNull();
  });

  it("pre-registration is a known listing status and a valid filter", () => {
    expect(AVAILABILITIES).toContain("pre-registration");
    expect(parseFilters({ availability: "pre-registration" }).availability).toBe("pre-registration");
  });

  it("message templates name the agent, the listing and its link in both languages", () => {
    for (const m of [en, ms]) {
      for (const key of ["whatsappMessage", "whatsappInterestMessage"] as const) {
        expect(m.property[key]).toContain("{agent}");
        expect(m.property[key]).toContain("{name}");
        expect(m.property[key]).toContain("{url}");
      }
    }
  });

  it("survive URL encoding, including symbols and emoji", () => {
    const text = "Hai UmarAhsan, saya berminat dengan Teres & Co 🏠. https://example.com/ms/properties/x?a=1#b";
    const url = contactLinks(agent, text).whatsapp!;
    expect(url.startsWith("https://wa.me/60175821684?text=")).toBe(true);
    expect(new URL(url).searchParams.get("text")).toBe(text);
  });
});
