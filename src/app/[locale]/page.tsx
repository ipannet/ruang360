import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PropertyCard } from "@/components/property/PropertyCard";
import { getProperties } from "@/lib/data";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternatesFor(locale, "") };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const listings = await getProperties();
  const steps = ["one", "two", "three"] as const;

  return (
    <>
      <section className="border-b border-line">
        <Container className="grid gap-10 py-12 md:py-16 lg:grid-cols-[3fr_2fr] lg:items-center">
          <div>
            <h1 className="font-display text-5xl font-normal leading-[0.95] tracking-tight text-forest md:text-7xl">
              {t("title")}
            </h1>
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
          <div className="rounded-card border border-line bg-paper p-6">
            <h2 className="font-display text-3xl font-normal text-forest">{t("threeDTitle")}</h2>
            <p className="mt-3 text-muted">{t("threeDBody")}</p>
          </div>
        </Container>
      </section>

      <section className="py-14">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-4xl font-normal text-forest md:text-5xl">{t("featuredTitle")}</h2>
              <p className="mt-2 text-muted">{t("featuredNote")}</p>
            </div>
            <Link href="/properties" className={buttonStyles("secondary")}>
              {t("viewAll")}
            </Link>
          </div>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((p) => (
              <li key={p.id}>
                <PropertyCard property={p} />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="border-t border-line py-14">
        <Container>
          <h2 className="font-display text-4xl font-normal text-forest md:text-5xl">{t("howTitle")}</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map((key, i) => (
              <li key={key} className="border-t-2 border-forest pt-4">
                <p className="text-sm font-semibold text-muted tabular-nums">0{i + 1}</p>
                <h3 className="mt-1 font-display text-3xl font-normal">{t(`steps.${key}.title`)}</h3>
                <p className="mt-2 text-muted">{t(`steps.${key}.body`)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
