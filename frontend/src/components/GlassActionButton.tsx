import type { ComponentProps, ReactNode } from "react";

import { GlassButton } from "@/components/ui/glass-button";
import { cn } from "@/lib/utils";

interface GlassActionButtonProps extends ComponentProps<"button"> {
  /** "glass" = frosted capsule, "solid" = high-emphasis white pill. */
  variant?: "glass" | "solid";
  /** Only affects "solid"; GlassButton has a fixed capsule height. */
  size?: "md" | "lg";
  children: ReactNode;
}

const sizeClasses = {
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-8 text-base",
} as const;

// GlassButton has no solid style and is generated code, so the solid look
// (matching GlassLinkButton's) lives here on a plain <button>.
export function GlassActionButton({
  variant = "glass",
  size = "md",
  type = "button",
  className,
  children,
  ...props
}: GlassActionButtonProps) {
  if (variant === "glass") {
    return (
      <GlassButton variant="capsule" type={type} className={className} {...props}>
        {children}
      </GlassButton>
    );
  }

  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-white font-semibold text-neutral-900 shadow-lg shadow-black/20",
        "outline-none transition-[filter,transform] hover:brightness-95 active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
        "disabled:pointer-events-none disabled:opacity-50",
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
