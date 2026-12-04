"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonStyles } from "@/components/ui/Button";
import { submitRequest, type RequestState } from "@/app/[locale]/properties/[slug]/actions";
import { REQUEST_LIMITS, VIEWING_SETTINGS, VIEWING_WINDOWS } from "@/data/viewing";
import {
  addDays,
  bookingRange,
  formatSlotDate,
  readRequestForm,
  validateRequest,
  windowRange,
  type ErrorCode,
  type FieldErrors,
  type FieldKey,
  type RequestMode,
} from "@/lib/viewing";
import { cn } from "@/lib/cn";

type Props = { slug: string; locale: string; mode: RequestMode; agentPhone?: string };

const noSubscribe = () => () => {};

const fieldClass =
  "mt-1 block min-h-11 w-full scroll-mt-28 rounded-control border border-line bg-paper px-3 text-base text-charcoal aria-[invalid=true]:border-error";

/** Errors are listed in the order the fields appear in the form. */
const FIELD_ORDER: FieldKey[] = [
  "name",
  "slots",
  ...Array.from({ length: VIEWING_SETTINGS.maxSlots }, (_, i) => `slot${i}` as FieldKey),
  "message",
  "consent",
];

/** The id of the control an error belongs to, so the summary can link to it. */
const fieldId = (key: FieldKey) =>
  key === "slots" ? "req-slot0Date" : key.startsWith("slot") ? `req-${key}Date` : `req-${key}`;
/** The id of an error message; "no slot chosen" has its own, shown under the group's legend. */
const errorId = (key: FieldKey) => (key === "slots" ? "req-slots-error" : `${fieldId(key)}-error`);

export function RequestForm({ slug, locale, mode, agentPhone }: Props) {
  const t = useTranslations("request");
  const [state, formAction, pending] = useActionState<RequestState, FormData>(submitRequest, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);
  // The answer the form was changed after; a changed form hides that answer's WhatsApp link.
  const [changedAfter, setChangedAfter] = useState<RequestState | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef<HTMLHeadingElement>(null);

  // Bookable dates depend on today's date in Malaysia, so they come from the browser, not the static page.
  const firstDay = useSyncExternalStore(noSubscribe, () => bookingRange(new Date()).min, () => null);
  const range = firstDay
    ? { min: firstDay, max: addDays(firstDay, VIEWING_SETTINGS.lastDayOffset - VIEWING_SETTINGS.firstDayOffset) }
    : null;

  const errors: FieldErrors = clientErrors ?? (state.status === "error" ? state.errors : {});
  const errorKeys = FIELD_ORDER.filter((key) => errors[key]);
  const values = state.status === "error" || state.status === "ready" ? state.values : undefined;
  // While a changed request is being checked, the previous WhatsApp link is hidden so it cannot be opened by mistake.
  // The same goes for a form that was changed since, or that failed the check in the browser.
  const showReady = state.status === "ready" && !pending && !clientErrors && changedAfter !== state;

  useEffect(() => {
    if (state.status === "error") summaryRef.current?.focus();
    if (state.status === "ready") readyRef.current?.focus();
  }, [state]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const result = validateRequest(readRequestForm(new FormData(e.currentTarget)), { mode, now: new Date() });
    if (!result.ok) {
      e.preventDefault();
      setClientErrors(result.errors);
      // Wait for the summary to render before moving focus to it.
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setClientErrors(null);
  }

  function message(code: ErrorCode): string {
    switch (code) {
      case "nameTooShort":
        return t("errors.nameTooShort", { min: REQUEST_LIMITS.nameMin });
      case "nameTooLong":
        return t("errors.nameTooLong", { max: REQUEST_LIMITS.nameMax });
      case "messageTooLong":
        return t("errors.messageTooLong", { max: REQUEST_LIMITS.messageMax });
      case "slotOutOfRange": {
        const r = range ?? bookingRange(new Date());
        return t("errors.slotOutOfRange", { min: formatSlotDate(r.min, locale), max: formatSlotDate(r.max, locale) });
      }
      default:
        return t(`errors.${code}`);
    }
  }

  const errorText = (key: FieldKey) =>
    errors[key] ? (
      <p id={errorId(key)} className="mt-1 text-sm font-semibold text-error">
        {message(errors[key]!)}
      </p>
    ) : null;
  const describedBy = (key: FieldKey, hint?: string, extra?: FieldKey) =>
    [hint, errors[key] ? errorId(key) : undefined, extra && errors[extra] ? errorId(extra) : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  if (state.status === "unavailable") {
    return (
      <p role="alert" className="rounded-control border border-line bg-paper p-4">
        {t("errors.unavailable")}
      </p>
    );
  }

  const readyPanel =
    state.status === "ready" && showReady ? (
      <div className="rounded-card border border-line bg-paper p-6" data-request-ready>
        <h3 ref={readyRef} tabIndex={-1} className="text-xl font-bold text-forest">
          {t("ready.title")}
        </h3>
        <p className="mt-2">{t(mode === "viewing" ? "ready.bodyViewing" : "ready.bodyInterest")}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={state.whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles("primary")}>
            {t("ready.open")}
          </a>
        </div>
        {agentPhone ? (
          <p className="mt-4 text-sm text-muted">
            {t.rich("ready.noWhatsapp", {
              phone: agentPhone,
              number: (chunks) => <span className="whitespace-nowrap">{chunks}</span>,
            })}
          </p>
        ) : null}
      </div>
    ) : null;

  const form = (
    <form
      // A new key after each server answer refills the fields from the returned values.
      key={state.status === "error" || state.status === "ready" ? JSON.stringify(state.values) : "new"}
      action={formAction}
      onSubmit={onSubmit}
      onChange={() => setChangedAfter(state)}
      noValidate
      className="rounded-card border border-line bg-paper p-6"
    >
      {/* Not bound to the action: see the note in actions.ts. The server re-checks both. */}
      <input type="hidden" name="property" value={slug} />
      <input type="hidden" name="locale" value={locale} />
      <div ref={summaryRef} tabIndex={-1} className="outline-none">
        {errorKeys.length > 0 ? (
          <div role="alert" className="mb-6 rounded-control border-2 border-error p-4">
            <p className="font-semibold">{t("errorSummary", { count: errorKeys.length })}</p>
            <ul className="mt-2 list-disc pl-5">
              {errorKeys.map((key) => (
                <li key={key}>
                  <a href={`#${fieldId(key)}`} className="text-error underline underline-offset-2">
                    {message(errors[key]!)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <label htmlFor="req-name" className="block font-semibold">
        {t("name")}
      </label>
      <input
        id="req-name"
        name="name"
        autoComplete="name"
        defaultValue={values?.name}
        maxLength={REQUEST_LIMITS.nameMax + 20}
        aria-required="true"
        aria-invalid={errors.name ? true : undefined}
        aria-describedby={describedBy("name")}
        className={fieldClass}
      />
      {errorText("name")}

      {mode === "viewing" ? (
        <fieldset className="mt-6" aria-describedby={describedBy("slots", "req-slots-hint")}>
          <legend className="font-semibold">{t("slotsLegend")}</legend>
          <p id="req-slots-hint" className="text-sm text-muted">
            {t("slotsHint")}
          </p>
          {errorText("slots")}
          {Array.from({ length: VIEWING_SETTINGS.maxSlots }, (_, i) => {
            const key = `slot${i}` as FieldKey;
            const invalid = Boolean(errors[key] || (i === 0 && errors.slots));
            return (
              <div key={i} role="group" aria-labelledby={`req-slot${i}-label`} className="mt-4">
                <p id={`req-slot${i}-label`} className="text-sm font-semibold">
                  {t("slotLabel", { number: i + 1 })}
                  {i > 0 ? <span className="font-normal text-muted"> ({t("optional")})</span> : null}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    {t("date")}
                    <input
                      id={`req-slot${i}Date`}
                      type="date"
                      name={`slot${i}Date`}
                      min={range?.min}
                      max={range?.max}
                      defaultValue={values?.slots[i]?.date}
                      aria-required={i === 0 ? "true" : undefined}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy(key, undefined, i === 0 ? "slots" : undefined)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="block text-sm">
                    {t("window")}
                    <select
                      name={`slot${i}Window`}
                      defaultValue={values?.slots[i]?.window ?? ""}
                      aria-required={i === 0 ? "true" : undefined}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy(key, undefined, i === 0 ? "slots" : undefined)}
                      className={fieldClass}
                    >
                      <option value="">{t("chooseWindow")}</option>
                      {VIEWING_WINDOWS.map((w) => (
                        <option key={w.id} value={w.id}>
                          {t(`windows.${w.id}`, { range: windowRange(w.id) })}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {errorText(key)}
              </div>
            );
          })}
        </fieldset>
      ) : null}

      <label htmlFor="req-message" className="mt-6 block font-semibold">
        {t("message")} <span className="font-normal text-muted">({t("optional")})</span>
      </label>
      <p id="req-message-hint" className="text-sm text-muted">
        {t("messageHint", { max: REQUEST_LIMITS.messageMax })}
      </p>
      <textarea
        id="req-message"
        name="message"
        rows={4}
        defaultValue={values?.message}
        aria-invalid={errors.message ? true : undefined}
        aria-describedby={describedBy("message", "req-message-hint")}
        className={cn(fieldClass, "py-2")}
      />
      {errorText("message")}

      <div className="mt-6 flex items-start gap-3">
        <input
          id="req-consent"
          type="checkbox"
          name="consent"
          defaultChecked={values?.consent}
          aria-required="true"
          aria-invalid={errors.consent ? true : undefined}
          aria-describedby={describedBy("consent", "req-privacy")}
          className="mt-1 h-5 w-5 shrink-0 accent-forest"
        />
        <label htmlFor="req-consent">{t(mode === "viewing" ? "consentViewing" : "consentInterest")}</label>
      </div>
      {errorText("consent")}
      <p id="req-privacy" className="mt-3 text-sm text-muted">
        {t("privacyNote")}{" "}
        <Link href="/privacy" className="font-semibold text-forest underline underline-offset-2">
          {t("privacyLink")}
        </Link>
      </p>

      <button type="submit" disabled={pending} className={buttonStyles("primary", "mt-6")}>
        {pending ? t("submitting") : t("submit")}
      </button>
    </form>
  );

  if (state.status !== "ready") return form;

  // After a successful check the form stays on the page, folded away behind "Edit request".
  // <details> opens without JavaScript, so editing also works when scripts are off.
  return (
    <div className="space-y-4">
      {readyPanel}
      <details key={JSON.stringify(state.values)} className="group">
        <summary
          className={buttonStyles(
            "secondary",
            "cursor-pointer list-none group-open:mb-4 [&::-webkit-details-marker]:hidden",
          )}
        >
          {t("ready.edit")}
        </summary>
        {form}
      </details>
    </div>
  );
}
