/** Small line drawings for the facts row. Decorative: the fact's text label always sits next to them. */
const paths = {
  bed: "M3 18v-6.5A1.5 1.5 0 0 1 4.5 10h15a1.5 1.5 0 0 1 1.5 1.5V18M3 15h18M6 10V7.5A1.5 1.5 0 0 1 7.5 6h3A1.5 1.5 0 0 1 12 7.5V10M3 18v1.5M21 18v1.5",
  bath: "M4 12h16v2.5a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 14.5V12ZM6 12V6.5a2 2 0 0 1 3.7-1.1M7.5 19l-1 1.5M16.5 19l1 1.5",
  area: "M4 4h16v16H4zM4 9h5M15 4v5M9 20v-6h11",
  floors: "M12 3 3 8l9 5 9-5-9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5",
} as const;

export type FactIconName = keyof typeof paths;

export function FactIcon({ name, className = "h-6 w-6" }: { name: FactIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
