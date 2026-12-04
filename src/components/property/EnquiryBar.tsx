import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { AvailabilityBadge } from "./AvailabilityBadge";
import type { Availability } from "@/data/types";

/**
 * Price and the way to the agent, always on screen: a bar fixed to the bottom
 * on phones, a sticky card beside the content on wide screens (one element, so
 * each button exists once). `whatsappUrl` is absent for sold or rented homes.
 */
export function EnquiryBar({
  price,
  availability,
  whatsappUrl,
  askLabel,
  has3d,
}: {
  price: string;
  availability: Availability;
  whatsappUrl?: string;
  askLabel: string;
  has3d: boolean;
}) {
  const t = useTranslations("property");

  return (
    <div
      data-enquiry-bar
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        "lg:sticky lg:top-24 lg:inset-auto lg:z-auto lg:rounded-card lg:border lg:p-6",
      )}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3 lg:max-w-none lg:flex-col lg:items-stretch lg:gap-4">
        <div className="min-w-0 flex-1">
          <div className="hidden lg:mb-3 lg:block">
            <AvailabilityBadge status={availability} />
          </div>
          <p className="hidden text-sm text-muted lg:block">{t("facts.price")}</p>
          <p className="truncate text-lg font-bold tabular-nums text-forest lg:font-display lg:text-4xl lg:font-normal">{price}</p>
        </div>
        {has3d ? (
          <a
            href="#model"
            aria-label={t("bar.open3d")}
            className={buttonStyles("secondary", "shrink-0 px-4 lg:order-2")}
          >
            <span aria-hidden="true" className="lg:hidden">
              3D
            </span>
            <span aria-hidden="true" className="hidden lg:inline">
              Ruang360 3D
            </span>
          </a>
        ) : null}
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={askLabel}
            className={buttonStyles("primary", "shrink-0 lg:order-1")}
          >
            <span aria-hidden="true" className="sm:hidden">
              WhatsApp
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              {askLabel}
            </span>
          </a>
        ) : (
          <a href="#agent" className={buttonStyles("primary", "shrink-0 lg:order-1")}>
            {t("contactAgent")}
          </a>
        )}
        <p className="hidden text-sm text-muted lg:order-3 lg:block">{t("agentIntro")}</p>
      </div>
    </div>
  );
}
