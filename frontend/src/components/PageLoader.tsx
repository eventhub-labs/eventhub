import { GlowBackground } from "@/components/GlowBackground";

export function PageLoader() {
  return (
    <div className="relative isolate flex min-h-svh items-center justify-center px-6">
      <GlowBackground />
      <p
        role="status"
        className="text-sm font-medium text-white/70 motion-safe:animate-pulse"
      >
        Loading…
      </p>
    </div>
  );
}
