"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors");
  return (
    <Container className="py-24">
      <h1 className="text-4xl font-bold text-forest">{t("errorTitle")}</h1>
      <p className="mt-4 max-w-xl text-lg text-muted">{t("errorBody")}</p>
      <Button className="mt-8" onClick={reset}>
        {t("retry")}
      </Button>
    </Container>
  );
}
