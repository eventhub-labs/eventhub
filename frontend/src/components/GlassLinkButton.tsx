import type { ReactNode } from "react";
import { Link, type LinkProps } from "react-router";

import { GlassSurface } from "@/components/ui/glass";
import { cn } from "@/lib/utils";

interface GlassLinkButtonProps extends Omit<LinkProps, "children"> {
  /** "glass" = frosted surface, "solid" = high-emphasis white pill. */
  variant?: "glass" | "solid";
  size?: "md" | "lg";
  children: ReactNode;
}

const sizeClasses = {
  md: "h-10 px-5 text-sm",
  lg: "h-14 px-8 text-base",
} as const;

// GlassButton renders a <button>, which can't be nested in a <Link>, so
// navigation buttons reuse its GlassSurface look on a real anchor instead.
export function GlassLinkButton({
  variant = "glass",
  size = "md",
  className,
  children,
  ...props
}: GlassLinkButtonProps) {
  const content = (
    <span className="relative z-10 inline-flex items-center gap-2 font-medium">{children}</span>
  );

  return (
    <Link
      className={cn(
        // No filter on the link itself: a filter on an ancestor stops the glass inside from
        // blurring the page, so hover feedback lives on the inner surface instead.
        "group inline-flex rounded-full outline-none transition-transform active:scale-95",
        "focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
        className,
      )}
      {...props}
    >
      {variant === "solid" ? (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-white text-neutral-900 shadow-lg shadow-black/20 transition-[filter] group-hover:brightness-110",
            sizeClasses[size],
          )}
        >
          {content}
        </span>
      ) : (
        <GlassSurface
          tint={0.35}
          radius={999}
          className="text-white"
          // Size on the content box (not the frame) so the hover overlay below spans the full pill.
          contentClassName={cn("flex items-center justify-center", sizeClasses[size])}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-white/0 transition-colors group-hover:bg-white/10"
          />
          {content}
        </GlassSurface>
      )}
    </Link>
  );
}
