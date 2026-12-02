import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PropertyCard } from "@/components/property/PropertyCard";
import { getProperties } from "@/lib/data";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const featured = (await getProperties())[0];
  const steps = ["one", "two", "three"] as const;

  return (
    <>
      <section className="border-b border-line">
        <Container className="grid gap-10 py-16 md:py-24 lg:grid-cols-[3fr_2fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-muted">{t("eyebrow")}</p>
            <h1 className="mt-4 text-4xl font-bold text-forest md:text-6xl">{t("title")}</h1>
            <p className="mt-6 max-w-xl text-lg text-muted">{t("subtitle")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/properties" className={buttonStyles("primary")}>
                {t("ctaBrowse")}
              </Link>
              <Link href="/about" className={buttonStyles("secondary")}>
                {t("ctaContact")}
              </Link>
            </div>
          </div>
          <div className="rounded-card bg-sand/50 p-8">
            <h2 className="text-xl font-bold text-forest">{t("threeDTitle")}</h2>
            <p className="mt-3 text-muted">{t("threeDBody")}</p>
          </div>
        </Container>
      </section>

      {featured ? (
        <section className="py-16">
          <Container>
            <h2 className="text-3xl font-bold text-forest">{t("featuredTitle")}</h2>
            <p className="mt-2 text-muted">{t("featuredNote")}</p>
            <div className="mt-8 max-w-md">
              <PropertyCard property={featured} />
            </div>
          </Container>
        </section>
      ) : null}

      <section className="border-t border-line py-16">
        <Container>
          <h2 className="text-3xl font-bold text-forest">{t("howTitle")}</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map((key, i) => (
              <li key={key} className="border-t-2 border-forest pt-4">
                <p className="text-sm font-semibold text-muted tabular-nums">0{i + 1}</p>
                <h3 className="mt-1 text-xl font-bold">{t(`steps.${key}.title`)}</h3>
                <p className="mt-2 text-muted">{t(`steps.${key}.body`)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
