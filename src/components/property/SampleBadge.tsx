import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";

export function SampleBadge() {
  const t = useTranslations("common");
  return <Badge tone="sample">{t("sampleBadge")}</Badge>;
}
