import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/Button";

/**
 * Honest stand-in for the future 3D viewer (M3). It is not interactive and
 * has no fake 3D controls. Its only action jumps to the photos on the page.
 */
export function ViewerSlot() {
  const t = useTranslations("property.viewer");
  return (
    <section
      aria-labelledby="viewer-title"
      className="flex min-h-[22rem] flex-col items-center justify-center gap-3 rounded-card border border-line bg-sand/50 p-8 text-center md:min-h-[28rem]"
    >
      <h2 id="viewer-title" className="text-2xl font-bold text-forest">
        {t("title")}
      </h2>
      <p className="text-sm font-semibold uppercase tracking-wide text-muted">{t("status")}</p>
      <p className="max-w-md text-muted">{t("body")}</p>
      <a href="#photos" className={buttonStyles("primary", "mt-2")}>
        {t("viewPhotos")}
      </a>
    </section>
  );
}
