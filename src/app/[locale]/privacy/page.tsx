import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Container } from "@/components/ui/Container";
import { agent } from "@/data/agent";
import { alternatesFor } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return { title: t("title"), alternates: alternatesFor(locale, "/privacy") };
}

const sections = ["collect", "whatsapp", "choice"] as const;

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const values = { agent: agent.name, phone: agent.phone ?? "" };

  return (
    <Container className="max-w-3xl py-12">
      <h1 className="font-display text-5xl font-normal text-forest md:text-6xl">{t("title")}</h1>
      <p className="mt-4 rounded-control border border-line bg-paper p-3 text-sm">{t("draft")}</p>
      <p className="mt-6 text-lg leading-relaxed">{t("intro")}</p>
      {sections.map((s) => (
        <section key={s} aria-labelledby={`privacy-${s}`} className="mt-10">
          <h2 id={`privacy-${s}`} className="text-2xl font-bold">
            {t(`${s}Heading`)}
          </h2>
          <p className="mt-3 text-lg leading-relaxed">{t(`${s}Body`, values)}</p>
        </section>
      ))}
    </Container>
  );
}
