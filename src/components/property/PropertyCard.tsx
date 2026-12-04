import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import { formatMYR } from "@/lib/format";
import type { LocaleCode, Property } from "@/data/types";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { SampleBadge } from "./SampleBadge";

export function PropertyCard({ property }: { property: Property }) {
  const locale = useLocale() as LocaleCode;
  const t = useTranslations();
  const name = property.name[locale];
  const photo = property.photos[0];

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-paper">
      <div className="relative">
        <PlaceholderImage
          label={t("common.placeholderPhoto")}
          caption={photo?.alt[locale]}
          className="aspect-[4/3] w-full"
        />
        <div className="absolute left-3 top-3 flex gap-2">
          {property.isSample ? <SampleBadge /> : null}
          <AvailabilityBadge status={property.availability} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="text-sm text-muted">
          {property.location.area}, {property.location.city}
        </p>
        <h3 className="font-display text-3xl font-normal leading-tight text-forest">
          <Link href={`/properties/${property.slug}`} className="after:absolute after:inset-0 hover:underline">
            {name}
          </Link>
        </h3>
        <p className="text-2xl font-bold tabular-nums">{formatMYR(property.priceMYR, locale)}</p>
        <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <li>{t("property.types." + property.type)}</li>
          <li>
            {property.bedrooms} {t("property.facts.bedrooms")}
          </li>
          <li>
            {property.bathrooms} {t("property.facts.bathrooms")}
          </li>
        </ul>
      </div>
    </article>
  );
}
