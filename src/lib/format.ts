import type { LocaleCode, Measured } from "@/data/types";

const intlLocale: Record<LocaleCode, string> = { en: "en-MY", ms: "ms-MY" };

export function formatMYR(amount: number, locale: LocaleCode): string {
  return new Intl.NumberFormat(intlLocale[locale], {
    style: "currency",
    currency: "MYR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatArea(area: Measured, locale: LocaleCode): string {
  const n = new Intl.NumberFormat(intlLocale[locale], { maximumFractionDigits: 0 }).format(area.value);
  return `${n} ${area.unit === "sqft" ? "sq ft" : "m²"}`;
}
