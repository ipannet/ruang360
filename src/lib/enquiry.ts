import type { Availability } from "@/data/types";

/**
 * What a WhatsApp enquiry about a listing is for. Viewings and questions are
 * handled by the agent in WhatsApp; the website only opens the chat with a
 * short message about the property. Nothing is collected or stored here.
 */
export type EnquiryKind = "viewing" | "interest";

/** Listings on sale invite a viewing, pre-registration projects invite interest, sold or rented ones neither. */
export function enquiryKind(availability: Availability): EnquiryKind | null {
  if (availability === "available" || availability === "under-offer") return "viewing";
  if (availability === "pre-registration") return "interest";
  return null;
}
