"use client";

// EventHub additions (not upstream), marked inline: exit animation, a fade
// instead of a slide for reduced motion, and an inert drawer while it closes.
// Re-apply if this file is re-pulled from the registry.

import {
  type ComponentProps,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { GlassSurface } from "@/components/ui/glass";
import { cn } from "@/lib/utils";

interface SheetCtx { open: boolean; setOpen: (v: boolean) => void }
const SheetContext = createContext<SheetCtx>({ open: false, setOpen: () => undefined });

export function GlassSheet({
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (v: boolean) => void;
  children?: ReactNode;
}) {
  const [internal, setInternal] = useState(defaultOpen);
  const open = controlled !== undefined ? controlled : internal;
  const setOpen = useCallback(
    (v: boolean) => {
      if (controlled === undefined) setInternal(v);
      onOpenChange?.(v);
    },
    [controlled, onOpenChange],
  );
  return <SheetContext.Provider value={{ open, setOpen }}>{children}</SheetContext.Provider>;
}

export function GlassSheetTrigger({ children, className, ...props }: ComponentProps<"button">) {
  const { setOpen } = useContext(SheetContext);
  return (
    <button type="button" className={cn("outline-none", className)} onClick={() => setOpen(true)} {...props}>
      {children}
    </button>
  );
}

type Side = "right" | "left" | "top" | "bottom";

const hidden: Record<Side, string> = {
  right: "translateX(100%)",
  left: "translateX(-100%)",
  top: "translateY(-100%)",
  bottom: "translateY(100%)",
};
const posClass: Record<Side, string> = {
  right: "right-0 top-0 h-full w-[min(24rem,90vw)]",
  left: "left-0 top-0 h-full w-[min(24rem,90vw)]",
  top: "left-0 top-0 w-full h-[min(20rem,80vh)]",
  bottom: "left-0 bottom-0 w-full h-[min(20rem,80vh)]",
};
const radius: Record<Side, number> = { right: 24, left: 24, top: 24, bottom: 24 };

// EventHub addition: the animations moved from an inline `animation` style into
// classes, because a media query can't override an inline style. Exit
// animations use `both` fill, so the drawer stays hidden until it unmounts.
const sheetCss = `
@keyframes glass-sheet-in{from{transform:var(--sheet-from)}to{transform:translate(0,0)}}
@keyframes glass-sheet-out{from{transform:translate(0,0)}to{transform:var(--sheet-from)}}
@keyframes glass-sheet-fade-in{from{opacity:0}}
@keyframes glass-sheet-fade-out{to{opacity:0}}
.glass-sheet-scrim{animation:glass-sheet-fade-in .2s ease-out both}
.glass-sheet-scrim[data-closing]{animation:glass-sheet-fade-out .24s ease-in both}
.glass-sheet-panel{animation:glass-sheet-in .34s cubic-bezier(.22,1,.36,1) both}
.glass-sheet-panel[data-closing]{animation:glass-sheet-out .24s cubic-bezier(.4,0,1,1) both}
@media (prefers-reduced-motion:reduce){
.glass-sheet-panel{animation-name:glass-sheet-fade-in}
.glass-sheet-panel[data-closing]{animation-name:glass-sheet-fade-out}
}`;

interface SheetContentProps extends ComponentProps<"div"> {
  side?: Side;
  tint?: number;
}

export function GlassSheetContent({
  side = "right",
  tint = 0.5,
  className,
  children,
  onAnimationEnd,
  ...props
}: SheetContentProps) {
  const { open, setOpen } = useContext(SheetContext);
  const [mounted, setMounted] = useState(false);
  // EventHub addition: the drawer stays rendered after `open` turns false
  // until its exit animation ends. Set during render (React's "adjusting state
  // when a prop changes" pattern), so it never misses a frame on open.
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  const closing = !open;

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, setOpen]);

  if (!mounted || !present) return null;

  return createPortal(
    // EventHub addition: inert while closing, so the drawer on its way out can't
    // be clicked or focused and drops out of the accessibility tree.
    <div className={cn("fixed inset-0 z-[100]", closing && "pointer-events-none")} inert={closing}>
      <style>{sheetCss}</style>
      <div
        data-closing={closing || undefined}
        className="glass-sheet-scrim absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setOpen(false)}
      />
      <GlassSurface
        role="dialog"
        aria-modal="true"
        data-closing={closing || undefined}
        tint={tint}
        radius={radius[side]}
        className={cn("glass-sheet-panel absolute", posClass[side], className)}
        contentClassName="h-full overflow-auto p-6"
        style={{ ["--sheet-from" as string]: hidden[side] } as React.CSSProperties}
        onAnimationEnd={(e) => {
          // EventHub addition: unmount once the exit animation ends. Animations
          // inside the drawer bubble up here too, so only the panel's own counts.
          if (closing && e.target === e.currentTarget) setPresent(false);
          onAnimationEnd?.(e);
        }}
        {...props}
      >
        {children}
      </GlassSurface>
    </div>,
    document.body,
  );
}

export function GlassSheetTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("text-lg font-semibold text-white", className)} {...props} />;
}
export function GlassSheetDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("mt-1.5 text-sm text-white/55", className)} {...props} />;
}
export function GlassSheetClose({ children, className, ...props }: ComponentProps<"button">) {
  const { setOpen } = useContext(SheetContext);
  return (
    <button type="button" className={cn("outline-none", className)} onClick={() => setOpen(false)} {...props}>
      {children}
    </button>
  );
}
