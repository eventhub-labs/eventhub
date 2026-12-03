import { cn } from "@/lib/utils";

interface GlowBackgroundProps {
  /** "home" = marketing pages, "auth" = login / register. */
  variant?: "home" | "auth";
}

const blobs = {
  home: [
    "-top-40 -left-32 size-[42rem] bg-indigo-600/45 blur-[140px]",
    "top-24 -right-40 size-[36rem] bg-rose-500/30 blur-[140px]",
    "top-[55%] left-1/3 size-[40rem] bg-teal-500/25 blur-[150px]",
  ],
  auth: [
    "-top-48 -right-40 size-[44rem] bg-indigo-500/45 blur-[150px]",
    "top-1/3 -left-24 size-[34rem] bg-teal-500/25 blur-[140px]",
    "-bottom-56 -left-40 size-[38rem] bg-orange-700/35 blur-[150px]",
  ],
} as const;

// Glass surfaces only look like glass when there is colour behind them to blur.
export function GlowBackground({ variant = "home" }: GlowBackgroundProps) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b0d1f]">
      {blobs[variant].map((classes) => (
        <div key={classes} className={cn("absolute rounded-full", classes)} />
      ))}
    </div>
  );
}
