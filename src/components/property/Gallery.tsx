"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";
import type { LocaleCode, PropertyPhoto } from "@/data/types";

/**
 * Photo grid with an accessible lightbox built on the native <dialog>
 * element (focus trap, Escape to close). Real photos are used when `src`
 * exists; otherwise a labelled placeholder is shown.
 */
export function Gallery({ photos }: { photos: PropertyPhoto[] }) {
  const locale = useLocale() as LocaleCode;
  const t = useTranslations("property.gallery");
  const tc = useTranslations("common");
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The thumbnail that opened the viewer. Safari does not focus buttons on click,
  // so focus is returned to it explicitly when the viewer closes.
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const [index, setIndex] = useState(0);
  const total = photos.length;

  function open(i: number, opener: HTMLButtonElement) {
    openerRef.current = opener;
    setIndex(i);
    dialogRef.current?.showModal();
  }
  const go = (delta: number) => setIndex((i) => (i + delta + total) % total);

  const render = (photo: PropertyPhoto, className: string) =>
    photo.src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo.src} alt={photo.alt[locale]} className={`${className} object-cover`} />
    ) : (
      <PlaceholderImage label={tc("placeholderPhoto")} caption={photo.alt[locale]} className={className} />
    );

  if (total === 0) return null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={(e) => open(i, e.currentTarget)}
              aria-label={t("open", { index: i + 1, total })}
              className="block w-full overflow-hidden rounded-card"
            >
              {render(photo, "aspect-[4/3] w-full")}
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => openerRef.current?.focus()}
        aria-label={t("counter", { index: index + 1, total })}
        onClick={(e) => {
          // A click on the backdrop targets the dialog element itself.
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        className="m-auto w-[min(92vw,56rem)] rounded-card bg-ivory p-0 backdrop:bg-charcoal/70"
      >
        <div className="p-4">
          {render(photos[index], "aspect-[4/3] w-full rounded-control")}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm text-muted">
              {t("counter", { index: index + 1, total })}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => go(-1)} disabled={total < 2}>
                {t("previous")}
              </Button>
              <Button variant="secondary" onClick={() => go(1)} disabled={total < 2}>
                {t("next")}
              </Button>
              <Button onClick={() => dialogRef.current?.close()}>{t("close")}</Button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
