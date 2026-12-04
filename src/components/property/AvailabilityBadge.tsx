import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import type { Availability } from "@/data/types";

export function AvailabilityBadge({ status }: { status: Availability }) {
  const t = useTranslations("property.availability");
  return <Badge tone={status === "available" ? "available" : "muted"}>{t(status)}</Badge>;
}
