import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";

export const alt = "Ruang360";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Plain brand card for link previews (WhatsApp, social). No property imagery. */
export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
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
        <div style={{ fontSize: 96, fontWeight: 700 }}>Ruang360</div>
        <div style={{ fontSize: 44, marginTop: 24, color: "#4F625A" }}>{t("ogTagline")}</div>
      </div>
    ),
    size,
  );
}
