import { describe, expect, it } from "vitest";
import { VIEWING_SETTINGS } from "@/data/viewing";
import { agent } from "@/data/agent";
import { contactLinks } from "@/lib/contact";
import { AVAILABILITIES, parseFilters } from "@/lib/filters";
import {
  addDays,
  bookingRange,
  buildWhatsAppText,
  formatSlotDate,
  malaysiaToday,
  readRequestForm,
  requestMode,
  validateRequest,
  windowRange,
  type RawRequest,
} from "@/lib/viewing";

// 2026-12-05 10:00 in Malaysia (UTC+8).
const NOW = new Date("2026-12-05T02:00:00Z");

const valid = (over: Partial<RawRequest> = {}): RawRequest => ({
  name: "Aminah binti Ali",
  message: "",
  consent: true,
  slots: [
    { date: "2026-12-06", window: "morning" },
    { date: "", window: "" },
    { date: "", window: "" },
  ],
  ...over,
});

describe("request mode", () => {
  it("offers viewings on sale, interest in pre-registration, nothing once sold or rented", () => {
    expect(requestMode("available")).toBe("viewing");
    expect(requestMode("under-offer")).toBe("viewing");
    expect(requestMode("pre-registration")).toBe("interest");
    expect(requestMode("sold")).toBeNull();
    expect(requestMode("rented")).toBeNull();
  });

  it("pre-registration is a known listing status and a valid filter", () => {
    expect(AVAILABILITIES).toContain("pre-registration");
    expect(parseFilters({ availability: "pre-registration" }).availability).toBe("pre-registration");
  });
});

describe("dates in Malaysia", () => {
  it("uses Malaysia's date, not UTC", () => {
    // 2026-12-05 23:30 UTC is already 2026-12-06 07:30 in Malaysia.
    expect(malaysiaToday(new Date("2026-12-05T23:30:00Z"))).toBe("2026-12-06");
    // 2026-12-05 15:59 UTC is 23:59 in Malaysia, still the 5th.
    expect(malaysiaToday(new Date("2026-12-05T15:59:00Z"))).toBe("2026-12-05");
  });

  it("books from tomorrow to 30 days ahead, across month and year ends", () => {
    expect(bookingRange(NOW)).toEqual({ min: "2026-12-06", max: "2027-01-04" });
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("formats dates in both languages", () => {
    expect(formatSlotDate("2026-12-12", "en")).toMatch(/Sat.*12.*Dec.*2026/);
    expect(formatSlotDate("2026-12-12", "ms")).toMatch(/12.*Dis.*2026/);
  });
});

describe("validateRequest", () => {
  it("accepts a valid request and tidies the name and message", () => {
    const r = validateRequest(valid({ name: "  Aminah   binti  Ali ", message: " Ada parking?\r\n " }), { mode: "viewing", now: NOW });
    expect(r).toEqual({
      ok: true,
      data: { name: "Aminah binti Ali", message: "Ada parking?", slots: [{ date: "2026-12-06", window: "morning" }] },
    });
  });

  it("checks name, consent and message", () => {
    const e = (over: Partial<RawRequest>) => {
      const r = validateRequest(valid(over), { mode: "viewing", now: NOW });
      return r.ok ? {} : r.errors;
    };
    expect(e({ name: "   " }).name).toBe("nameRequired");
    expect(e({ name: "A" }).name).toBe("nameTooShort");
    expect(e({ name: "A".repeat(81) }).name).toBe("nameTooLong");
    expect(e({ name: "Ali\nBaba" }).name).toBe("invalidCharacters");
    expect(e({ consent: false }).consent).toBe("consentRequired");
    expect(e({ message: "x".repeat(501) }).message).toBe("messageTooLong");
    expect(e({ message: "line one\nline two" }).message).toBeUndefined();
    expect(e({ message: "bad\u0007bell" }).message).toBe("invalidCharacters");
  });

  it("checks each slot", () => {
    const slots = (s: RawRequest["slots"]) => {
      const r = validateRequest(valid({ slots: s }), { mode: "viewing", now: NOW });
      return r.ok ? {} : r.errors;
    };
    const empty = { date: "", window: "" };
    expect(slots([empty, empty, empty]).slots).toBe("slotRequired");
    expect(slots([{ date: "2026-12-06", window: "" }, empty, empty]).slot0).toBe("slotIncomplete");
    expect(slots([{ date: "2026-12-05", window: "morning" }, empty, empty]).slot0).toBe("slotOutOfRange"); // today
    expect(slots([{ date: "2027-01-05", window: "morning" }, empty, empty]).slot0).toBe("slotOutOfRange"); // day 31
    expect(slots([{ date: "2027-01-04", window: "evening" }, empty, empty])).toEqual({}); // day 30
    expect(slots([{ date: "2026-02-30", window: "morning" }, empty, empty]).slot0).toBe("slotInvalid");
    expect(slots([{ date: "2026-12-06", window: "midnight" }, empty, empty]).slot0).toBe("slotInvalid");
    const dup = slots([{ date: "2026-12-06", window: "morning" }, { date: "2026-12-06", window: "morning" }, empty]);
    expect(dup.slot1).toBe("slotDuplicate");
    // An optional later slot with a problem is reported even when the first is fine.
    expect(slots([{ date: "2026-12-06", window: "morning" }, empty, { date: "2026-12-07", window: "" }]).slot2).toBe("slotIncomplete");
  });

  it("respects excluded weekdays", () => {
    const saved = VIEWING_SETTINGS.excludedWeekdays;
    VIEWING_SETTINGS.excludedWeekdays = [0]; // Sunday
    try {
      const r = validateRequest(valid({ slots: [{ date: "2026-12-06", window: "morning" }] }), { mode: "viewing", now: NOW }); // a Sunday
      expect(r.ok ? {} : r.errors).toEqual({ slot0: "slotDayUnavailable" });
    } finally {
      VIEWING_SETTINGS.excludedWeekdays = saved;
    }
  });

  it("ignores slots when registering interest", () => {
    const r = validateRequest(valid({ slots: [{ date: "garbage", window: "x" }] }), { mode: "interest", now: NOW });
    expect(r).toEqual({ ok: true, data: { name: "Aminah binti Ali", message: "", slots: [] } });
  });

  it("never accepts more than the maximum number of slots", () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ date: addDays("2026-12-06", i), window: "morning" }));
    const r = validateRequest(valid({ slots: many }), { mode: "viewing", now: NOW });
    expect(r.ok && r.data.slots).toHaveLength(VIEWING_SETTINGS.maxSlots);
  });
});

describe("readRequestForm", () => {
  it("reads named fields and treats a missing checkbox as no consent", () => {
    const fd = new FormData();
    fd.set("name", "Ali");
    fd.set("slot0Date", "2026-12-06");
    fd.set("slot0Window", "evening");
    const raw = readRequestForm(fd);
    expect(raw.consent).toBe(false);
    expect(raw.slots).toHaveLength(3);
    expect(raw.slots[0]).toEqual({ date: "2026-12-06", window: "evening" });
    expect(raw.message).toBe("");
  });

  it("cuts oversized fields so they are refused but never echoed back in full", () => {
    const fd = new FormData();
    fd.set("name", "A".repeat(100_000));
    fd.set("message", "x".repeat(100_000));
    fd.set("slot0Date", "9".repeat(5_000));
    const raw = readRequestForm(fd);
    expect(raw.name.length).toBeLessThanOrEqual(100);
    expect(raw.message.length).toBeLessThanOrEqual(520);
    expect(raw.slots[0].date.length).toBeLessThanOrEqual(20);
    const r = validateRequest({ ...raw, consent: true }, { mode: "viewing", now: NOW });
    expect(r.ok ? {} : r.errors).toMatchObject({ name: "nameTooLong", message: "messageTooLong", slot0: "slotIncomplete" });
  });
});

describe("WhatsApp message", () => {
  const labels = {
    intro: "Hi UmarAhsan, I would like to view Sample Terrace.",
    slotsHeading: "Preferred times:",
    windowLabel: (id: "morning" | "afternoon" | "evening") => `${id} (${windowRange(id)})`,
    nameLabel: "Name",
    messageLabel: "Message",
    linkLabel: "Listing",
  };

  it("lists the slots, name, message and listing link", () => {
    const text = buildWhatsAppText(
      { name: "Aminah", message: "Parking? 🚗", slots: [{ date: "2026-12-12", window: "morning" }, { date: "2026-12-13", window: "evening" }] },
      { mode: "viewing", locale: "en", propertyUrl: "https://example.com/en/properties/x", labels },
    );
    expect(text.split("\n")).toEqual([
      "Hi UmarAhsan, I would like to view Sample Terrace.",
      "",
      "Preferred times:",
      `1. ${formatSlotDate("2026-12-12", "en")}, morning (09:00–12:00)`,
      `2. ${formatSlotDate("2026-12-13", "en")}, evening (17:00–20:00)`,
      "",
      "Name: Aminah",
      "Message: Parking? 🚗",
      "Listing: https://example.com/en/properties/x",
    ]);
  });

  it("has no time list when registering interest, and survives URL encoding", () => {
    const text = buildWhatsAppText(
      { name: "Siti & Co", message: "", slots: [] },
      { mode: "interest", locale: "ms", propertyUrl: "https://example.com/ms/properties/x", labels },
    );
    expect(text).not.toContain("Preferred times");
    const url = contactLinks(agent, text).whatsapp!;
    expect(url.startsWith("https://wa.me/60175821684?text=")).toBe(true);
    expect(new URL(url).searchParams.get("text")).toBe(text);
  });
});
