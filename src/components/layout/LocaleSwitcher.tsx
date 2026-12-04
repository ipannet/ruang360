"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";

const labels: Record<Locale, string> = { en: "EN", ms: "BM" };

/** Switches language while keeping the current page and its query string. */
export function LocaleSwitcher() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  function switchTo(next: Locale) {
    if (next === locale) return;
    const qs = window.location.search.replace(/^\?/, "");
    router.replace(qs ? `${pathname}?${qs}` : pathname, { locale: next });
  }

  return (
    <div role="group" aria-label={t("language")} className="flex overflow-hidden rounded-control border border-line">
      {routing.locales.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => switchTo(code)}
          aria-pressed={code === locale}
          lang={code}
          aria-label={code === "en" ? t("english") : t("malay")}
          className={cn(
            "min-h-11 min-w-11 px-3 text-sm font-semibold transition-colors duration-200",
            code === locale ? "bg-forest text-ivory" : "bg-transparent text-charcoal hover:bg-sand/40",
          )}
        >
          {labels[code]}
        </button>
      ))}
    </div>
  );
}
