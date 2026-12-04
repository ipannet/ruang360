import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";

/**
 * Shared button styling. Use `buttonStyles` on links so links and buttons
 * look identical and share the same states (hover, focus, disabled).
 */
export function buttonStyles(variant: ButtonVariant = "primary", className?: string): string {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 text-sm font-semibold",
    "transition-colors duration-200 ease-out",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    variant === "primary" && "bg-forest text-ivory hover:bg-forest-hover active:bg-forest-hover",
    variant === "secondary" && "border border-forest bg-transparent text-forest hover:bg-forest hover:text-ivory",
    variant === "ghost" && "text-forest hover:bg-sand/40",
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant = "primary", className, type = "button", ...rest }: Props) {
  return <button type={type} className={buttonStyles(variant, className)} {...rest} />;
}
