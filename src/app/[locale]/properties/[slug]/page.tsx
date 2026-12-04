import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { Container } from "@/components/ui/Container";
import { AgentCard } from "@/components/property/AgentCard";
import { AvailabilityBadge } from "@/components/property/AvailabilityBadge";
import { FactGrid } from "@/components/property/FactGrid";
import { Gallery } from "@/components/property/Gallery";
import { SampleBadge } from "@/components/property/SampleBadge";
import { ShareLink } from "@/components/property/ShareLink";
import { ViewerSlot } from "@/components/property/ViewerSlot";
import { EnquiryBar } from "@/components/property/EnquiryBar";
import { KeyFacts } from "@/components/property/KeyFacts";
import { RoomStory } from "@/components/property/RoomStory";
import { formatMYR } from "@/lib/format";
import { agent } from "@/data/agent";
import type { LocaleCode } from "@/data/types";
import { getModelSpec, getProperties, getPropertyBySlug } from "@/lib/data";
import { ViewerLoader } from "@/viewer/ViewerLoader";
import { alternatesFor, siteUrl } from "@/lib/seo";
import { contactLinks } from "@/lib/contact";
import { enquiryKind } from "@/lib/enquiry";
import { buttonStyles } from "@/components/ui/Button";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams() {
  const properties = await getProperties();
  return routing.locales.flatMap((locale) => properties.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property || !hasLocale(routing.locales, locale)) return {};
  const siteName = (await getTranslations({ locale, namespace: "common" }))("siteName");
  const description = property.description[locale].slice(0, 160);
  return {
    title: property.name[locale],
    description,
    alternates: alternatesFor(locale, `/properties/${property.slug}`),
    // Nested metadata replaces the layout's openGraph object, so site name and locale are repeated here.
    openGraph: {
      siteName,
      type: "website",
      locale: locale === "ms" ? "ms_MY" : "en_MY",
      title: property.name[locale],
      description,
      url: `/${locale}/properties/${property.slug}`,
      // A nested openGraph object drops the layout's file-based share image, so link it again (WhatsApp shows it).
      images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: siteName }],
    },
  };
}

export default async function PropertyPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();

  const l = locale as LocaleCode;
  // NEXT_PUBLIC_DISABLE_3D=true turns the viewer off; the page stays complete without it.
  const spec =
    process.env.NEXT_PUBLIC_DISABLE_3D === "true" || !property.modelSpecId ? undefined : await getModelSpec(property.modelSpecId);
  const t = await getTranslations("property");
  const tv = await getTranslations("viewer");
  const tw = await getTranslations("walk");
  // Viewer text is sent to the browser only on pages that show the viewer.
  const viewerMessages = spec ? { viewer: ((await getMessages()) as Record<string, unknown>).viewer } : {};
  const tc = await getTranslations("common");
  const shareUrl = `${siteUrl}/${l}/properties/${property.slug}`;
  // Viewings are arranged in WhatsApp: every button opens the agent's chat with a short message about this listing.
  const kind = enquiryKind(property.availability);
  const enquiry = t(kind === "interest" ? "whatsappInterestMessage" : "whatsappMessage", {
    agent: agent.name,
    name: property.name[l],
    url: shareUrl,
  });
  const whatsappUrl = contactLinks(agent, enquiry).whatsapp;
  const askLabel = kind === "interest" ? t("askInterest") : t("askWhatsapp");

  const modelRoomIds = new Set(spec?.rooms.map((r) => r.id) ?? []);
  const sectionTitle = "font-display text-4xl font-normal text-forest md:text-5xl";

  return (
    <>
      <Container className="pb-16 pt-6">
        <Link href="/properties" className="text-sm font-semibold text-forest underline underline-offset-4">
          {tc("backToListings")}
        </Link>

        <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-12">
          <div className="min-w-0">
            <header>
              <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                {property.isSample ? <SampleBadge /> : null}
                <AvailabilityBadge status={property.availability} />
                {property.isSample ? <p className="text-sm text-muted">{tc("sampleNotice")}</p> : null}
              </div>
              <h1 className="font-display text-5xl font-normal leading-[0.95] tracking-tight text-forest md:text-7xl">
                {property.name[l]}
              </h1>
              <p className="mt-3 font-display text-2xl italic text-muted md:text-3xl">
                {property.location.area}, {property.location.city}, {property.location.state}
              </p>
              <p className="mt-6 text-3xl font-bold tabular-nums text-charcoal lg:hidden">{formatMYR(property.priceMYR, l)}</p>
              <div className="mt-5">
                <KeyFacts property={property} />
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 sm:gap-3">
                {kind && whatsappUrl ? (
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles("primary")}>
                    {askLabel}
                  </a>
                ) : (
                  <a href="#agent" className={buttonStyles("primary")}>
                    {t("contactAgent")}
                  </a>
                )}
                <ShareLink url={shareUrl} title={property.name[l]} />
              </div>
            </header>

            {spec ? (
              <section id="model" aria-labelledby="viewer-title" className="mt-12 scroll-mt-24">
                <h2 id="viewer-title" className={sectionTitle}>
                  {t("threeDTitle")} <span className="italic text-muted">· Ruang360</span>
                </h2>
                <p className="mb-5 mt-3 max-w-3xl text-muted">{tv("intro")}</p>
                {spec.walkable ? (
                  <div className="mb-5">
                    <Link href={`/properties/${property.slug}/walkthrough`} className={buttonStyles("secondary")}>
                      {tw("enter")}
                    </Link>
                  </div>
                ) : null}
                <noscript>
                  <p className="mb-4 rounded-control border border-line bg-paper p-3 text-sm">{tv("noscript")}</p>
                  <style>{"[data-viewer-loading],[data-viewer-controls]{display:none}"}</style>
                </noscript>
                <NextIntlClientProvider messages={viewerMessages}>
                  <ViewerLoader spec={spec} rooms={property.rooms} />
                </NextIntlClientProvider>
              </section>
            ) : (
              <div className="mt-12">
                <ViewerSlot />
              </div>
            )}

            <section aria-labelledby="rooms-title" className="mt-20">
              <h2 id="rooms-title" className={sectionTitle}>
                {t("story.title")}
              </h2>
              {property.rooms.length > 0 ? <p className="mb-8 mt-3 max-w-2xl text-muted">{t("story.lead")}</p> : null}
              <RoomStory property={property} modelRoomIds={modelRoomIds} />
            </section>

            <section aria-labelledby="overview" className="mt-20">
              <h2 id="overview" className={`${sectionTitle} mb-6`}>
                {t("sections.overview")}
              </h2>
              <p className="mb-10 max-w-3xl text-lg leading-relaxed">{property.description[l]}</p>
              <FactGrid property={property} />
            </section>

            <section id="photos" aria-labelledby="photos-title" className="mt-20 scroll-mt-24">
              <h2 id="photos-title" className={`${sectionTitle} mb-6`}>
                {t("sections.gallery")}
              </h2>
              <Gallery photos={property.photos} />
            </section>

            <section aria-labelledby="plans-title" className="mt-20">
              <h2 id="plans-title" className={`${sectionTitle} mb-6`}>
                {t("sections.floorPlans")}
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {property.floorPlans.map((plan) => (
                  <li key={plan.floorId} className="rounded-card border border-line bg-paper p-5">
                    <p className="font-display text-2xl italic text-forest">{plan.label[l]}</p>
                    {plan.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={plan.src} alt={plan.label[l]} className="mt-3 w-full" />
                    ) : (
                      <p className="mt-3 text-sm text-muted">{t("floorPlanPlaceholder")}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="amenities-title" className="mt-20">
              <h2 id="amenities-title" className={`${sectionTitle} mb-6`}>
                {t("sections.amenities")}
              </h2>
              {property.amenities.length > 0 ? (
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {property.amenities.map((a, i) => (
                    <li key={i} className="flex justify-between gap-4 border-t border-line py-3">
                      <span>
                        <span className="font-semibold">{a.name[l]}</span>
                        <span className="block text-sm text-muted">{t(`amenityCategories.${a.category}`)}</span>
                      </span>
                      {a.distanceKm !== undefined ? (
                        <span className="tabular-nums text-muted">
                          {!a.verified ? "~" : ""}
                          {t("distanceKm", { distance: a.distanceKm })}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">{t("noAmenities")}</p>
              )}
            </section>
          </div>

          <aside className="lg:pt-2">
            <EnquiryBar
              price={formatMYR(property.priceMYR, l)}
              availability={property.availability}
              whatsappUrl={kind ? whatsappUrl : undefined}
              askLabel={askLabel}
              has3d={Boolean(spec)}
            />
          </aside>
        </div>
      </Container>

      <section id="agent" aria-labelledby="agent-title" className="-mb-24 scroll-mt-24 bg-brand py-16 text-charcoal lg:py-20">
        <Container className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_28rem] lg:items-end">
          <div>
            <h2 id="agent-title" className="font-display text-5xl font-normal leading-none md:text-7xl">
              {t("closing.title")}
            </h2>
            <p className="mt-5 max-w-xl text-lg">{t("agentIntro")}</p>
          </div>
          <AgentCard agent={agent} message={kind ? enquiry : undefined} whatsappLabel={kind ? askLabel : undefined} />
        </Container>
      </section>
    </>
  );
}
