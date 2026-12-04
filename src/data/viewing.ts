/**
 * Viewing request settings (decided 2026-12-04; to be confirmed with the agent).
 * Plain data so the agent's hours can change without touching the form code.
 */
export const VIEWING_TIME_ZONE = "Asia/Kuala_Lumpur";

export const VIEWING_WINDOWS = [
  { id: "morning", start: "09:00", end: "12:00" },
  { id: "afternoon", start: "12:00", end: "17:00" },
  { id: "evening", start: "17:00", end: "20:00" },
] as const;

export type ViewingWindowId = (typeof VIEWING_WINDOWS)[number]["id"];

export const VIEWING_SETTINGS = {
  /** First bookable day, counted from today in Malaysia (1 = tomorrow). */
  firstDayOffset: 1,
  /** Last bookable day, counted from today in Malaysia. */
  lastDayOffset: 30,
  maxSlots: 3,
  /** Days with no viewings: 0 = Sunday … 6 = Saturday. None for now. */
  excludedWeekdays: [] as number[],
};

export const REQUEST_LIMITS = { nameMin: 2, nameMax: 80, messageMax: 500 };
