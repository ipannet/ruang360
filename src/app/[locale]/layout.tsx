import type { Metadata } from "next";
import { Instrument_Serif, Inter, Manrope } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { siteUrl } from "@/lib/seo";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
// Editorial display serif for page and section titles (regular and italic only: never set it bold).
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const siteName = (await getTranslations({ locale, namespace: "common" }))("siteName");
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t("title"), template: `%s | ${siteName}` },
    description: t("description"),
    openGraph: {
      siteName,
      type: "website",
      locale: locale === "ms" ? "ms_MY" : "en_MY",
      title: t("title"),
      description: t("description"),
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("common");
  // Send only the namespaces used by client components to the browser.
  const all = (await getMessages()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const clientMessages = {
    nav: all.nav,
    common: all.common,
    errors: all.errors,
    property: { gallery: all.property.gallery, share: all.property.share },
  };

  return (
    <html lang={locale} className={`${inter.variable} ${manrope.variable} ${instrument.variable}`}>
      <body className="flex min-h-screen flex-col">
        <NextIntlClientProvider messages={clientMessages}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-forest focus:px-4 focus:py-3 focus:text-ivory"
          >
            {t("skipToContent")}
          </a>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
