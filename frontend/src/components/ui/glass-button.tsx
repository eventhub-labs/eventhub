"use client";

import { type ComponentProps, type ReactNode, useRef } from "react";
import { GlassSurface, type GlassSurfaceHandle } from "@/components/ui/glass";
import {
  Track,
  glide,
  easeGel,
  easeSoft,
  PRESS,
  RELEASE,
} from "@/components/ui/glass-motion";
import { cn } from "@/lib/utils";

interface GlassButtonProps extends ComponentProps<"button"> {
  /** Frosted tint 0–1. */
  tint?: number;
  /**
   * "icon" = circular disc, "capsule" = text pill, "solid" = white high-emphasis pill,
   * "danger" = red pill for destructive actions (solid and danger ignore tint).
   */
  variant?: "icon" | "capsule" | "solid" | "danger";
  /** EventHub addition (not upstream): "md" = 48 px, "sm" = 40 px (the height of GlassInput). */
  size?: "md" | "sm";
  children?: ReactNode;
}

// EventHub addition (not upstream): sizes. Re-apply if this file is re-pulled from the registry.
const sizeClasses = {
  md: { icon: "size-12", capsule: "h-12 px-6", solid: "h-12 px-6 text-base" },
  sm: { icon: "size-10", capsule: "h-10 px-4", solid: "h-10 px-4 text-sm" },
} as const;

// EventHub addition (not upstream): fill colours of the solid-shaped variants.
const filledClasses = {
  solid: "bg-white text-neutral-900",
  danger: "bg-red-300 text-neutral-950",
} as const;

export function GlassButton({
  tint = 0.4,
  variant = "icon",
  size = "md",
  children,
  className,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  ...props
}: GlassButtonProps) {
  const surface = useRef<GlassSurfaceHandle | null>(null);
  const scaleEl = useRef<HTMLSpanElement | null>(null);
  const scale = useRef(new Track(1));
  const isIcon = variant === "icon";
  // EventHub addition (not upstream): "danger" is shaped like "solid".
  const isSolid = variant === "solid" || variant === "danger";

  const press = () => {
    scale.current.watch((v) => {
      if (scaleEl.current) scaleEl.current.style.scale = String(v);
    });
    surface.current?.setTintLift(-0.14);
    glide(scale.current, 0.92, PRESS, easeGel);
  };

  const release = () => {
    surface.current?.setTintLift(0);
    glide(scale.current, 1, RELEASE, easeSoft);
  };

  return (
    <button
      type="button"
      className={cn(
        "relative select-none outline-none transition-[filter] focus-visible:brightness-110",
        "disabled:pointer-events-none disabled:opacity-50",
        isIcon || isSolid ? "rounded-full" : "rounded-2xl",
        isSolid &&
          "hover:brightness-90 focus-visible:ring-2 focus-visible:ring-white/70",
        className,
      )}
      onPointerDown={(e) => {
        press();
        onPointerDown?.(e);
      }}
      onPointerUp={(e) => {
        release();
        onPointerUp?.(e);
      }}
      onPointerLeave={(e) => {
        release();
        onPointerLeave?.(e);
      }}
      onPointerCancel={(e) => {
        release();
        onPointerCancel?.(e);
      }}
      {...props}
    >
      <span
        ref={scaleEl}
        className="block origin-center"
        style={{ scale: "1" }}
      >
        {/* EventHub addition (not upstream): solid and danger variants. Re-apply if this file is re-pulled from the registry. */}
        {variant === "solid" || variant === "danger" ? (
          <span
            className={cn(
              "flex w-full items-center justify-center rounded-full font-semibold shadow-lg shadow-black/20",
              filledClasses[variant],
              sizeClasses[size].solid,
            )}
          >
            {children}
          </span>
        ) : (
          <GlassSurface
            handleRef={surface}
            tint={tint}
            radius={isIcon ? 999 : 16}
            className={cn("text-white", sizeClasses[size][variant])}
            contentClassName="flex items-center justify-center"
          >
            <span className="relative z-10 text-sm font-medium">
              {children}
            </span>
          </GlassSurface>
        )}
      </span>
    </button>
  );
}
