"use server";

import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { agent } from "@/data/agent";
import { getPropertyBySlug } from "@/lib/data";
import { contactLinks } from "@/lib/contact";
import { siteUrl } from "@/lib/seo";
import {
  buildWhatsAppText,
  readRequestForm,
  requestMode,
  validateRequest,
  windowRange,
  type FieldErrors,
  type RawRequest,
} from "@/lib/viewing";

export type RequestState =
  | { status: "idle" }
  | { status: "unavailable" }
  | { status: "error"; errors: FieldErrors; values: RawRequest }
  | { status: "ready"; whatsappUrl: string; values: RawRequest };

/**
 * Checks a viewing request or register-interest form and returns a WhatsApp
 * link with the message filled in. This is a public endpoint: the listing is
 * looked up from its slug, and its form type and the agent are decided here,
 * never taken from the browser.
 * Nothing is stored, logged or sent from the server.
 *
 * The listing and language arrive as hidden form fields, not with `.bind()`:
 * in Next 16.4.6 a bound action submitted without JavaScript hangs the server
 * (found 2026-12-05). Both are checked here like any other input.
 */
export async function submitRequest(_prev: RequestState, formData: FormData): Promise<RequestState> {
  const slug = formData.get("property");
  const locale = formData.get("locale");
  if (typeof slug !== "string" || typeof locale !== "string" || !hasLocale(routing.locales, locale)) {
    return { status: "unavailable" };
  }
  const property = await getPropertyBySlug(slug);
  const mode = property ? requestMode(property.availability) : null;
  const whatsapp = contactLinks(agent).whatsapp;
  if (!property || !mode || !whatsapp) return { status: "unavailable" };

  const values = readRequestForm(formData);
  const result = validateRequest(values, { mode, now: new Date() });
  if (!result.ok) return { status: "error", errors: result.errors, values };

  const t = await getTranslations({ locale, namespace: "request" });
  const name = property.name[locale];
  const text = buildWhatsAppText(result.data, {
    mode,
    locale,
    propertyUrl: `${siteUrl}/${locale}/properties/${property.slug}`,
    labels: {
      intro: t(mode === "viewing" ? "whatsapp.introViewing" : "whatsapp.introInterest", { agent: agent.name, name }),
      slotsHeading: t("whatsapp.slotsHeading"),
      windowLabel: (id) => t(`windows.${id}`, { range: windowRange(id) }),
      nameLabel: t("whatsapp.name"),
      messageLabel: t("whatsapp.message"),
      linkLabel: t("whatsapp.link"),
    },
  });
  return { status: "ready", whatsappUrl: contactLinks(agent, text).whatsapp!, values };
}
