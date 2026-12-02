import { cn } from "@/lib/cn";

/**
 * Flat, clearly labelled stand-in for a photo that does not exist yet.
 * It never pretends to be a real photograph of a property.
 */
export function PlaceholderImage({
  label,
  caption,
  className,
}: {
  label: string;
  caption?: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={caption ? `${label}: ${caption}` : label}
      className={cn("flex flex-col items-center justify-center gap-1 bg-sand/60 text-center text-charcoal", className)}
    >
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11l9-7 9 7" />
        <path d="M5 10v10h14V10" />
        <path d="M10 20v-6h4v6" />
      </svg>
      <span className="text-xs font-semibold uppercase tracking-wide">{label}</span>
      {caption ? <span className="px-3 text-xs text-muted">{caption}</span> : null}
    </div>
  );
}
