import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatMYR } from "@/lib/format";
import { serializeFilters, type ListingFilters } from "@/lib/filters";
import type { LocaleCode } from "@/data/types";

type Key = "type" | "minBedrooms" | "availability" | "minPrice" | "maxPrice";

/** Removable chips for each active filter. Plain links: no JavaScript needed. */
export function ActiveFilters({ filters }: { filters: ListingFilters }) {
  const locale = useLocale() as LocaleCode;
  const t = useTranslations("listing.chips");
  const tp = useTranslations("property");

  const chips: Array<{ key: Key; label: string }> = [];
  if (filters.type) chips.push({ key: "type", label: tp(`types.${filters.type}`) });
  if (filters.minBedrooms !== undefined) chips.push({ key: "minBedrooms", label: t("beds", { count: filters.minBedrooms }) });
  if (filters.availability) chips.push({ key: "availability", label: tp(`availability.${filters.availability}`) });
  if (filters.minPrice !== undefined) chips.push({ key: "minPrice", label: t("minPrice", { price: formatMYR(filters.minPrice, locale) }) });
  if (filters.maxPrice !== undefined) chips.push({ key: "maxPrice", label: t("maxPrice", { price: formatMYR(filters.maxPrice, locale) }) });

  if (chips.length === 0) return null;

  const hrefWithout = (key: Key) => {
    const qs = serializeFilters({ ...filters, [key]: undefined }).toString();
    return qs ? `/properties?${qs}` : "/properties";
  };

  return (
    <ul aria-label={t("label")} className="mt-6 flex flex-wrap gap-2">
      {chips.map(({ key, label }) => (
        <li key={key}>
          <Link
            href={hrefWithout(key)}
            aria-label={t("remove", { label })}
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-forest px-3 text-sm font-semibold text-forest transition-colors duration-200 hover:bg-forest hover:text-ivory"
          >
            {label}
            <span aria-hidden="true">×</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
