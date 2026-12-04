import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { formatArea } from "@/lib/format";
import type { LocaleCode, Property } from "@/data/types";
import { FactIcon, type FactIconName } from "./FactIcon";

/** The facts that decide a visit, in one row under the title. The full list is in the overview (FactGrid). */
export function KeyFacts({ property }: { property: Property }) {
  const locale = useLocale() as LocaleCode;
  const t = useTranslations("property.facts");
  const tc = useTranslations("common");
  const area = property.builtUpArea;

  const items: { icon: FactIconName; label: string; value: React.ReactNode }[] = [
    { icon: "bed", label: t("bedrooms"), value: property.bedrooms },
    { icon: "bath", label: t("bathrooms"), value: property.bathrooms },
    { icon: "floors", label: t("floors"), value: property.floors },
  ];
  if (area) {
    items.push({
      icon: "area",
      label: t("builtUpArea"),
      value: (
        <span className="inline-flex flex-wrap items-center gap-2">
          {formatArea(area, locale)}
          {!area.verified ? (
            <span title={tc("indicativeHint")}>
              <Badge tone="muted">{tc("indicative")}</Badge>
            </span>
          ) : null}
        </span>
      ),
    });
  }

  return (
    <dl className="grid grid-cols-3 gap-x-3 border-y border-line sm:flex sm:flex-wrap sm:divide-x sm:divide-line">
      {items.map((item) => (
        <div
          key={item.icon}
          className={cn(
            "flex items-center gap-2 py-3 sm:gap-3 sm:px-6 sm:py-4 sm:first:pl-0",
            // On phones the area (the widest value) takes its own line.
            item.icon === "area" && "col-span-3 border-t border-line sm:border-t-0",
          )}
        >
          <FactIcon name={item.icon} className="h-6 w-6 shrink-0 text-forest sm:h-7 sm:w-7" />
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{item.label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{item.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
