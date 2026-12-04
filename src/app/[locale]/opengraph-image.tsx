import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";

export const alt = "UmarAhsan Legacy Hartanah";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Plain brand card for link previews (WhatsApp, social). No property imagery. */
export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const siteName = (await getTranslations({ locale, namespace: "common" }))("siteName");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          background: "#F5F4EF",
          color: "#29483F",
        }}
      >
        <div style={{ width: 96, height: 12, background: "#E8B931", marginBottom: 32 }} />
        <div style={{ fontSize: 80, fontWeight: 700, lineHeight: 1.1 }}>{siteName}</div>
        <div style={{ fontSize: 44, marginTop: 24, color: "#4F625A" }}>{t("ogTagline")}</div>
      </div>
    ),
    size,
  );
}
