import type { Availability } from "@/data/types";
import {
  REQUEST_LIMITS,
  VIEWING_SETTINGS,
  VIEWING_TIME_ZONE,
  VIEWING_WINDOWS,
  type ViewingWindowId,
} from "@/data/viewing";

/**
 * Viewing request and register-interest logic, shared by the form (instant
 * feedback) and the server action (the check that counts). Nothing here stores
 * or sends personal data: the result is only turned into a WhatsApp link.
 */

export type RequestMode = "viewing" | "interest";

/** Which form a listing gets: viewings for listings on sale, interest for pre-registration, none once sold or rented. */
export function requestMode(availability: Availability): RequestMode | null {
  if (availability === "available" || availability === "under-offer") return "viewing";
  if (availability === "pre-registration") return "interest";
  return null;
}

export type RawSlot = { date: string; window: string };
export type RawRequest = { name: string; message: string; consent: boolean; slots: RawSlot[] };
export type Slot = { date: string; window: ViewingWindowId };
export type ViewingRequest = { name: string; message: string; slots: Slot[] };

export type FieldKey = "name" | "message" | "consent" | "slots" | `slot${number}`;
export type ErrorCode =
  | "nameRequired"
  | "nameTooShort"
  | "nameTooLong"
  | "invalidCharacters"
  | "messageTooLong"
  | "consentRequired"
  | "slotRequired"
  | "slotIncomplete"
  | "slotInvalid"
  | "slotOutOfRange"
  | "slotDayUnavailable"
  | "slotDuplicate";
export type FieldErrors = Partial<Record<FieldKey, ErrorCode>>;

export type ValidationResult = { ok: true; data: ViewingRequest } | { ok: false; errors: FieldErrors };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Control characters; the message may still contain line breaks and tabs.
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const CONTROL_OR_BREAK = /[\u0000-\u001f\u007f]/;

/** Today's date in Malaysia as YYYY-MM-DD, whatever the server's or browser's own time zone. */
export function malaysiaToday(now: Date): string {
  // formatToParts, not format(): the shape of a formatted date string differs between browsers.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: VIEWING_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Adds whole days to a YYYY-MM-DD date (calendar arithmetic, no time zone involved). */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** First and last bookable dates (inclusive) for a request made at `now`. */
export function bookingRange(now: Date): { min: string; max: string } {
  const today = malaysiaToday(now);
  return { min: addDays(today, VIEWING_SETTINGS.firstDayOffset), max: addDays(today, VIEWING_SETTINGS.lastDayOffset) };
}

function isRealDate(isoDate: string): boolean {
  if (!ISO_DATE.test(isoDate)) return false;
  const d = new Date(`${isoDate}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === isoDate;
}

function weekday(isoDate: string): number {
  return new Date(`${isoDate}T00:00:00Z`).getUTCDay();
}

const WINDOW_IDS = VIEWING_WINDOWS.map((w) => w.id) as readonly string[];

/**
 * Reads the form fields into a plain object. Missing fields become empty
 * strings. Each field is cut to a little over its limit, so an oversized
 * submission is still refused but is never echoed back in full.
 */
export function readRequestForm(formData: FormData): RawRequest {
  const caps: Record<string, number> = { name: REQUEST_LIMITS.nameMax + 20, message: REQUEST_LIMITS.messageMax + 20 };
  const text = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v.slice(0, caps[key] ?? 20) : "";
  };
  return {
    name: text("name"),
    message: text("message"),
    consent: text("consent") === "on",
    slots: Array.from({ length: VIEWING_SETTINGS.maxSlots }, (_, i) => ({
      date: text(`slot${i}Date`),
      window: text(`slot${i}Window`),
    })),
  };
}

export function validateRequest(raw: RawRequest, opts: { mode: RequestMode; now: Date }): ValidationResult {
  const errors: FieldErrors = {};

  const name = raw.name.trim().replace(/\s+/g, " ");
  if (!name) errors.name = "nameRequired";
  else if (CONTROL_OR_BREAK.test(raw.name.trim())) errors.name = "invalidCharacters";
  else if (name.length < REQUEST_LIMITS.nameMin) errors.name = "nameTooShort";
  else if (name.length > REQUEST_LIMITS.nameMax) errors.name = "nameTooLong";

  const message = raw.message.replace(/\r\n?/g, "\n").trim();
  if (CONTROL.test(message)) errors.message = "invalidCharacters";
  else if (message.length > REQUEST_LIMITS.messageMax) errors.message = "messageTooLong";

  if (!raw.consent) errors.consent = "consentRequired";

  const slots: Slot[] = [];
  if (opts.mode === "viewing") {
    const { min, max } = bookingRange(opts.now);
    const seen = new Set<string>();
    raw.slots.slice(0, VIEWING_SETTINGS.maxSlots).forEach((s, i) => {
      const date = s.date.trim();
      const win = s.window.trim();
      if (!date && !win) return;
      const key = `slot${i}` as const;
      if (!date || !win) errors[key] = "slotIncomplete";
      else if (!isRealDate(date) || !WINDOW_IDS.includes(win)) errors[key] = "slotInvalid";
      else if (date < min || date > max) errors[key] = "slotOutOfRange";
      else if (VIEWING_SETTINGS.excludedWeekdays.includes(weekday(date))) errors[key] = "slotDayUnavailable";
      else if (seen.has(`${date}/${win}`)) errors[key] = "slotDuplicate";
      else {
        seen.add(`${date}/${win}`);
        slots.push({ date, window: win as ViewingWindowId });
      }
    });
    const slotErrors = Object.keys(errors).some((k) => k.startsWith("slot"));
    if (slots.length === 0 && !slotErrors) errors.slots = "slotRequired";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { name, message, slots } };
}

export type MessageLabels = {
  /** Opening line, already filled with the property name. */
  intro: string;
  /** Heading before the list of slots (viewing mode only). */
  slotsHeading: string;
  /** Label for each time window, e.g. "morning (9am–12pm)". */
  windowLabel: (id: ViewingWindowId) => string;
  nameLabel: string;
  messageLabel: string;
  linkLabel: string;
};

/** Formats a YYYY-MM-DD date for people, e.g. "Sat, 12 Dec 2026". */
export function formatSlotDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "ms" ? "ms-MY" : "en-MY", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** The text that opens pre-filled in WhatsApp. */
export function buildWhatsAppText(
  data: ViewingRequest,
  opts: { mode: RequestMode; locale: string; propertyUrl: string; labels: MessageLabels },
): string {
  const { labels } = opts;
  const lines = [labels.intro, ""];
  if (opts.mode === "viewing" && data.slots.length > 0) {
    lines.push(labels.slotsHeading);
    data.slots.forEach((s, i) => lines.push(`${i + 1}. ${formatSlotDate(s.date, opts.locale)}, ${labels.windowLabel(s.window)}`));
    lines.push("");
  }
  lines.push(`${labels.nameLabel}: ${data.name}`);
  if (data.message) lines.push(`${labels.messageLabel}: ${data.message}`);
  lines.push(`${labels.linkLabel}: ${opts.propertyUrl}`);
  return lines.join("\n");
}

/** "09:00–12:00": 24-hour time reads the same in English and Malay. */
export function windowRange(id: ViewingWindowId): string {
  const w = VIEWING_WINDOWS.find((x) => x.id === id)!;
  return `${w.start}–${w.end}`;
}
