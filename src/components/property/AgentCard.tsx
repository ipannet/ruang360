import { useTranslations } from "next-intl";
import { buttonStyles } from "@/components/ui/Button";
import { contactLinks } from "@/lib/contact";
import type { AgentContact } from "@/data/types";

/** `message` pre-fills the WhatsApp chat (e.g. about one listing); `whatsappLabel` replaces the plain "WhatsApp" label. */
export function AgentCard({
  agent,
  message,
  whatsappLabel,
}: {
  agent: AgentContact;
  message?: string;
  whatsappLabel?: string;
}) {
  const t = useTranslations("property.agent");
  const links = contactLinks(agent, message);
  const hasContact = Boolean(links.tel || links.whatsapp || links.mailto);

  return (
    <div className="rounded-card border border-line bg-paper p-6">
      <p className="text-xl font-bold text-forest">{agent.name}</p>
      {agent.agencyName ? <p className="text-muted">{agent.agencyName}</p> : null}
      {agent.renNumber ? (
        <p className="text-sm text-muted">
          {t("ren")} {agent.renNumber}
        </p>
      ) : null}

      {agent.isPlaceholder ? (
        <p className="mt-3 rounded-control bg-sand/50 p-3 text-sm">{t("placeholderNotice")}</p>
      ) : null}

      {hasContact ? (
        <div className="mt-4 flex flex-wrap gap-3">
          {links.whatsapp ? (
            <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className={buttonStyles("primary")}>
              {whatsappLabel ?? t("whatsapp")}
            </a>
          ) : null}
          {links.tel ? (
            <a href={links.tel} className={buttonStyles("secondary")}>
              {t("call")}
            </a>
          ) : null}
          {links.mailto ? (
            <a href={links.mailto} className={buttonStyles("secondary")}>
              {t("email")}
            </a>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">{t("noContact")}</p>
      )}
    </div>
  );
}
