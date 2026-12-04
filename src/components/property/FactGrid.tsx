import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { formatArea, formatMYR } from "@/lib/format";
import type { LocaleCode, Measured, Property } from "@/data/types";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

export function FactGrid({ property }: { property: Property }) {
  const locale = useLocale() as LocaleCode;
  const t = useTranslations("property");
  const tc = useTranslations("common");

  const area = (m?: Measured) =>
    m ? (
      <span className="flex flex-wrap items-center gap-2">
        {formatArea(m, locale)}
        {!m.verified ? (
          <span title={tc("indicativeHint")}>
            <Badge tone="muted">{tc("indicative")}</Badge>
          </span>
        ) : null}
      </span>
    ) : (
      <span className="font-normal text-muted">{t("facts.notProvided")}</span>
    );

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
      <Fact label={t("facts.price")}>{formatMYR(property.priceMYR, locale)}</Fact>
      <Fact label={t("facts.type")}>{t(`types.${property.type}`)}</Fact>
      <Fact label={t("facts.tenure")}>
        {property.tenure ? t(`tenure.${property.tenure}`) : <span className="font-normal text-muted">{t("facts.notProvided")}</span>}
      </Fact>
      <Fact label={t("facts.floors")}>{property.floors}</Fact>
      <Fact label={t("facts.bedrooms")}>{property.bedrooms}</Fact>
      <Fact label={t("facts.bathrooms")}>{property.bathrooms}</Fact>
      <Fact label={t("facts.landArea")}>{area(property.landArea)}</Fact>
      <Fact label={t("facts.builtUpArea")}>{area(property.builtUpArea)}</Fact>
    </dl>
  );
}
