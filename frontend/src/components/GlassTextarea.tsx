import { useRef, type ComponentProps, type FocusEvent } from "react";

import { GlassSurface, type GlassSurfaceHandle } from "@/components/ui/glass";

interface GlassTextareaProps extends ComponentProps<"textarea"> {
  tint?: number;
  radius?: number;
}

// website-glass has no textarea; this mirrors GlassInput: same tint, the tint
// lifts on focus and a soft ring glows. `className` styles the glass frame
// (like GlassInput), every other prop goes to the <textarea>.
export function GlassTextarea({
  tint = 0.4,
  radius = 20,
  className,
  onFocus,
  onBlur,
  ...props
}: GlassTextareaProps) {
  const surfaceRef = useRef<GlassSurfaceHandle | null>(null);

  const handleFocus = (event: FocusEvent<HTMLTextAreaElement>) => {
    surfaceRef.current?.setTintLift(0.1);
    onFocus?.(event);
  };

  const handleBlur = (event: FocusEvent<HTMLTextAreaElement>) => {
    surfaceRef.current?.setTintLift(0);
    onBlur?.(event);
  };

  return (
    <GlassSurface
      handleRef={surfaceRef}
      tint={tint}
      radius={radius}
      className={className}
    >
      <textarea
        className="peer block min-h-28 w-full resize-y bg-transparent px-4 py-3 text-sm text-white caret-white/70 outline-none placeholder:text-white/30"
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...props}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.35),0_0_16px_rgb(255_255_255/0.08)] transition-opacity duration-200 peer-focus:opacity-100"
      />
    </GlassSurface>
  );
}
