import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Container } from "@/components/ui/Container";
import { AgentCard } from "@/components/property/AgentCard";
import { agent } from "@/data/agent";
import { alternatesFor } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("title"), alternates: alternatesFor(locale, "/about") };
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("about");

  return (
    <Container className="py-12">
      <h1 className="font-display text-5xl font-normal text-forest md:text-6xl">{t("title")}</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-2">
        <div className="space-y-10">
          <section aria-labelledby="about-h">
            <h2 id="about-h" className="text-2xl font-bold">
              {t("aboutHeading")}
            </h2>
            <p className="mt-3 text-lg leading-relaxed">{t("aboutBody")}</p>
          </section>
          <section aria-labelledby="scope-h">
            <h2 id="scope-h" className="text-2xl font-bold">
              {t("scopeHeading")}
            </h2>
            <p className="mt-3 text-lg leading-relaxed">{t("scopeBody")}</p>
          </section>
        </div>
        <section id="contact" aria-labelledby="contact-h" className="scroll-mt-24">
          <h2 id="contact-h" className="text-2xl font-bold">
            {t("contactHeading")}
          </h2>
          <p className="mb-6 mt-3 text-muted">{t("contactBody")}</p>
          <AgentCard agent={agent} />
        </section>
      </div>
    </Container>
  );
}
