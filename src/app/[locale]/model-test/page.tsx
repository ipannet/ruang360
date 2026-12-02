import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { SampleBadge } from "@/components/property/SampleBadge";
import { routing } from "@/i18n/routing";
import { getModelSpec, getProperties } from "@/lib/data";
import { ViewerLoader } from "@/viewer/ViewerLoader";

/**
 * Technical test page for the GLB adapter: the same illustrative sample house,
 * loaded from public/models/sample-terrace.glb. Not linked, not in the sitemap,
 * not indexed.
 */
type Props = { params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "glbTest" });
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function ModelTestPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const spec = await getModelSpec("sample-terrace-glb-v1");
  const terrace = (await getProperties()).find((p) => p.modelSpecId === "sample-terrace-v1");
  if (!spec || !terrace) notFound();
  const t = await getTranslations("glbTest");
  const viewer = ((await getMessages()) as Record<string, unknown>).viewer;

  return (
    <Container className="py-8">
      <div className="mb-3">
        <SampleBadge />
      </div>
      <h1 className="text-3xl font-bold text-forest">{t("title")}</h1>
      <p className="mb-6 mt-2 max-w-3xl text-muted">{t("intro")}</p>
      <section id="model" aria-label={t("title")}>
        <NextIntlClientProvider messages={{ viewer }}>
          <ViewerLoader spec={spec} rooms={terrace.rooms} />
        </NextIntlClientProvider>
      </section>
    </Container>
  );
}
