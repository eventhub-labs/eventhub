import type { ComponentProps } from "react";

import { GlowBackground } from "@/components/GlowBackground";

interface PageLoaderProps {
  /** Match the page that's loading so the background doesn't jump when it appears. */
  variant?: ComponentProps<typeof GlowBackground>["variant"];
}

export function PageLoader({ variant }: PageLoaderProps) {
  return (
    <div className="relative isolate flex min-h-svh items-center justify-center px-6">
      <GlowBackground variant={variant} />
      <p
        role="status"
        className="text-sm font-medium text-white/70 motion-safe:animate-pulse"
      >
        Loading…
      </p>
    </div>
  );
}
