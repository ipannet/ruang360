import { cn } from "@/lib/cn";

/**
 * Flat, clearly labelled stand-in for a photo that does not exist yet.
 * The line drawing is a generic house outline; it never pretends to be a
 * photograph or a depiction of a real property.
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
      className={cn("relative flex items-end justify-start overflow-hidden bg-sand/60 p-3 text-charcoal", className)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 120"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full text-forest/25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d="M0 98h200" />
        <path d="M44 98V58l56-30 56 30v40" />
        <path d="M44 58h112" />
        <path d="M88 98V76h24v22" />
        <path d="M58 72h18v14H58zM124 72h18v14h-18z" />
      </svg>
      <div className="relative">
        <span className="block text-xs font-semibold uppercase tracking-wide">{label}</span>
        {caption ? <span className="block text-xs text-muted">{caption}</span> : null}
      </div>
    </div>
  );
}
