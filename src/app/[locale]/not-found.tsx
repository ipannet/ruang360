import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function NotFound() {
  const t = useTranslations("errors");
  const tn = useTranslations("nav");
  return (
    <Container className="py-24">
      <h1 className="text-4xl font-bold text-forest">{t("notFoundTitle")}</h1>
      <p className="mt-4 max-w-xl text-lg text-muted">{t("notFoundBody")}</p>
      <Link href="/" className={buttonStyles("primary", "mt-8")}>
        {tn("home")}
      </Link>
    </Container>
  );
}
