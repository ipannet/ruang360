import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { Container } from "@/components/ui/Container";
import { SampleBadge } from "@/components/property/SampleBadge";
import type { LocaleCode } from "@/data/types";
import { getModelSpec, getProperties, getPropertyBySlug } from "@/lib/data";
import { alternatesFor } from "@/lib/seo";
import { WalkthroughLoader } from "@/viewer/walk/WalkthroughLoader";

type Props = { params: Promise<{ locale: string; slug: string }> };

async function walkableSpec(modelSpecId: string | undefined) {
  if (!modelSpecId) return undefined;
  const spec = await getModelSpec(modelSpecId);
  return spec?.walkable ? spec : undefined;
}

export async function generateStaticParams() {
  const properties = await getProperties();
  const walkable: typeof properties = [];
  for (const p of properties) if (await walkableSpec(p.modelSpecId)) walkable.push(p);
  return routing.locales.flatMap((locale) => walkable.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property || !hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "walk" });
  return {
    title: t("pageTitle", { name: property.name[locale] }),
    description: t("intro"),
    alternates: alternatesFor(locale, `/properties/${property.slug}/walkthrough`),
  };
}

export default async function WalkthroughPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();
  // With 3D turned off the property page is the whole experience.
  if (process.env.NEXT_PUBLIC_DISABLE_3D === "true") redirect({ href: `/properties/${property.slug}`, locale });
  const spec = await walkableSpec(property.modelSpecId);
  if (!spec) notFound();

  const l = locale as LocaleCode;
  const t = await getTranslations("walk");
  const all = (await getMessages()) as Record<string, unknown>;
  const propertyPath = `/properties/${property.slug}`;

  return (
    <Container className="py-6">
      <Link href={propertyPath} className="text-sm font-semibold text-forest underline underline-offset-4">
        {t("backToProperty")}
      </Link>
      <div className="mb-2 mt-4 flex flex-wrap gap-2">{property.isSample ? <SampleBadge /> : null}</div>
      <h1 className="text-2xl font-bold text-forest md:text-3xl">{t("heading", { name: property.name[l] })}</h1>
      <p className="mb-4 mt-1 max-w-3xl text-muted">{t("intro")}</p>
      <noscript>
        <p className="mb-4 rounded-control border border-line bg-paper p-3 text-sm">{t("noscript")}</p>
        <style>{"[data-viewer-loading],[data-walk-controls]{display:none}"}</style>
      </noscript>
      <NextIntlClientProvider messages={{ viewer: all.viewer, walk: all.walk }}>
        <WalkthroughLoader
          spec={spec}
          rooms={property.rooms}
          exitHref={`${propertyPath}#model`}
          photosHref={`/${locale}${propertyPath}#photos`}
        />
      </NextIntlClientProvider>
    </Container>
  );
}
