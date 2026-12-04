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
  const floorName = (floorId: string) =>
    property.floorPlans.find((f) => f.floorId === floorId)?.label[l] ?? floorId;

  return (
    <Container className="py-8">
      <Link href="/properties" className="text-sm font-semibold text-forest underline underline-offset-4">
        {tc("backToListings")}
      </Link>

      <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            {property.isSample ? <SampleBadge /> : null}
            <AvailabilityBadge status={property.availability} />
          </div>
          <h1 className="text-3xl font-bold text-forest md:text-5xl">{property.name[l]}</h1>
          <p className="mt-2 text-muted">
            {property.location.area}, {property.location.city}, {property.location.state}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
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

      {property.isSample ? (
        <p className="mt-6 rounded-control border border-line bg-paper p-3 text-sm">{tc("sampleNotice")}</p>
      ) : null}

      {spec ? (
        <section id="model" aria-labelledby="viewer-title" className="mt-8 scroll-mt-24">
          <h2 id="viewer-title" className="text-2xl font-bold">
            {tv("title")}
          </h2>
          <p className="mb-4 mt-1 max-w-3xl text-muted">{tv("intro")}</p>
          <div className="mb-4 flex flex-wrap gap-3">
            {spec.walkable ? (
              <Link href={`/properties/${property.slug}/walkthrough`} className={buttonStyles("secondary")}>
                {tw("enter")}
              </Link>
            ) : null}
            {kind && whatsappUrl ? (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles("secondary")}>
                {askLabel}
              </a>
            ) : null}
          </div>
          <noscript>
            <p className="mb-4 rounded-control border border-line bg-paper p-3 text-sm">{tv("noscript")}</p>
            <style>{"[data-viewer-loading],[data-viewer-controls]{display:none}"}</style>
          </noscript>
          <NextIntlClientProvider messages={viewerMessages}>
            <ViewerLoader spec={spec} rooms={property.rooms} />
          </NextIntlClientProvider>
        </section>
      ) : (
        <div className="mt-8">
          <ViewerSlot />
        </div>
      )}

      <section aria-labelledby="overview" className="mt-12">
        <h2 id="overview" className="mb-6 text-2xl font-bold">
          {t("sections.overview")}
        </h2>
        <FactGrid property={property} />
        <p className="mt-8 max-w-3xl text-lg leading-relaxed">{property.description[l]}</p>
      </section>

      <section id="photos" aria-labelledby="photos-title" className="mt-14 scroll-mt-24">
        <h2 id="photos-title" className="mb-6 text-2xl font-bold">
          {t("sections.gallery")}
        </h2>
        <Gallery photos={property.photos} />
      </section>

      <section aria-labelledby="rooms-title" className="mt-14">
        <h2 id="rooms-title" className="mb-6 text-2xl font-bold">
          {t("sections.rooms")}
        </h2>
        {property.rooms.length > 0 ? (
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {property.rooms.map((room) => (
              <li key={room.id} className="flex justify-between border-t border-line py-3">
                <span className="font-semibold">{room.name[l]}</span>
                <span className="text-muted">{floorName(room.floorId)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">{t("noRooms")}</p>
        )}
      </section>

      <section aria-labelledby="plans-title" className="mt-14">
        <h2 id="plans-title" className="mb-6 text-2xl font-bold">
          {t("sections.floorPlans")}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {property.floorPlans.map((plan) => (
            <li key={plan.floorId} className="rounded-card border border-line bg-paper p-5">
              <p className="font-semibold">{plan.label[l]}</p>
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

      <section aria-labelledby="amenities-title" className="mt-14">
        <h2 id="amenities-title" className="mb-6 text-2xl font-bold">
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

      <section id="agent" aria-labelledby="agent-title" className="mt-14 max-w-xl scroll-mt-24">
        <h2 id="agent-title" className="text-2xl font-bold">
          {t("sections.agent")}
        </h2>
        <p className="mb-6 mt-2 text-muted">{t("agentIntro")}</p>
        <AgentCard agent={agent} message={kind ? enquiry : undefined} whatsappLabel={kind ? askLabel : undefined} />
      </section>
    </Container>
  );
}
