import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/Container";

export function Footer() {
  const t = useTranslations("footer");
  const tc = useTranslations("common");
  return (
    <footer className="mt-24 border-t border-line bg-charcoal text-ivory">
      <Container className="grid gap-6 py-12 md:grid-cols-2">
        <div>
          <p className="flex items-center gap-2 font-heading text-xl font-bold">
            <span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-brand" />
            {tc("siteName")}
          </p>
          <p className="mt-2 text-ivory/85">{t("tagline")}</p>
        </div>
        <div className="text-sm text-ivory/85">
          <p>{t("disclaimer")}</p>
          <p className="mt-4">
            <Link href="/privacy" className="font-semibold underline underline-offset-4">
              {t("privacy")}
            </Link>
          </p>
          <p className="mt-4">{t("rights")}</p>
        </div>
      </Container>
    </footer>
  );
}
