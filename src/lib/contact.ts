import type { AgentContact } from "@/data/types";

/** Builds real contact links only from details that exist. */
export function contactLinks(agent: AgentContact, message?: string) {
  const digits = (s: string) => s.replace(/\D/g, "");
  return {
    tel: agent.phone ? `tel:+${digits(agent.phone)}` : undefined,
    whatsapp: agent.whatsapp
      ? `https://wa.me/${digits(agent.whatsapp)}${message ? `?text=${encodeURIComponent(message)}` : ""}`
      : undefined,
    mailto: agent.email ? `mailto:${agent.email}` : undefined,
  };
}
