import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button, buttonStyles } from "@/components/ui/Button";
import { AVAILABILITIES, PROPERTY_TYPES, SORT_KEYS, type ListingFilters as Filters } from "@/lib/filters";

const fieldClass =
  "min-h-11 w-full rounded-control border border-line bg-paper px-3 text-sm text-charcoal";

/**
 * A plain GET form: the URL is the single source of truth, filtering works
 * without JavaScript, and results are shareable links.
 */
export function ListingFilters({ values }: { values: Filters }) {
  const t = useTranslations("listing");
  const tp = useTranslations("property");

  return (
    <form method="get" aria-labelledby="filters-title" className="rounded-card border border-line bg-paper p-5">
      <h2 id="filters-title" className="text-lg font-bold">
        {t("filters.title")}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t("filters.type")}
          <select name="type" defaultValue={values.type ?? ""} className={fieldClass}>
            <option value="">{t("filters.anyType")}</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {tp(`types.${type}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t("filters.bedrooms")}
          <select name="beds" defaultValue={values.minBedrooms?.toString() ?? ""} className={fieldClass}>
            <option value="">{t("filters.anyBedrooms")}</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {t("filters.beds", { count: n })}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t("filters.availability")}
          <select name="availability" defaultValue={values.availability ?? ""} className={fieldClass}>
            <option value="">{t("filters.anyAvailability")}</option>
            {AVAILABILITIES.map((a) => (
              <option key={a} value={a}>
                {tp(`availability.${a}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t("filters.minPrice")}
          <input name="min" type="number" inputMode="numeric" min={0} step={10000} defaultValue={values.minPrice ?? ""} className={fieldClass} />
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t("filters.maxPrice")}
          <input name="max" type="number" inputMode="numeric" min={0} step={10000} defaultValue={values.maxPrice ?? ""} className={fieldClass} />
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t("filters.sort")}
          <select name="sort" defaultValue={values.sort} className={fieldClass}>
            {SORT_KEYS.map((key) => (
              <option key={key} value={key}>
                {t(`sort.${key}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button type="submit">{t("filters.apply")}</Button>
        <Link href="/properties" className={buttonStyles("secondary")}>
          {t("filters.reset")}
        </Link>
      </div>
    </form>
  );
}
