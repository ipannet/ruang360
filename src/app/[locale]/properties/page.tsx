import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Container } from "@/components/ui/Container";
import { ActiveFilters } from "@/components/property/ActiveFilters";
import { ListingFilters } from "@/components/property/ListingFilters";
import { PropertyCard } from "@/components/property/PropertyCard";
import { getProperties } from "@/lib/data";
import { applyFilters, parseFilters } from "@/lib/filters";
import { alternatesFor } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "listing" });
  return { title: t("title"), alternates: alternatesFor(locale, "/properties") };
}

export default async function PropertiesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("listing");

  const filters = parseFilters(await searchParams);
  const results = applyFilters(await getProperties(), filters);

  return (
    <Container className="py-12">
      <h1 className="font-display text-5xl font-normal text-forest md:text-6xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-muted">{t("intro")}</p>

      <div className="mt-8">
        <ListingFilters values={filters} />
      </div>
      <ActiveFilters filters={filters} />

      <p role="status" className="mt-8 font-semibold">
        {t("resultCount", { count: results.length })}
      </p>

      {results.length > 0 ? (
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((p) => (
            <li key={p.id}>
              <PropertyCard property={p} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-card border border-line bg-paper p-8">
          <h2 className="text-xl font-bold">{t("emptyTitle")}</h2>
          <p className="mt-2 text-muted">{t("emptyBody")}</p>
        </div>
      )}
    </Container>
  );
}
