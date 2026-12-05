import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { GlassLinkButton } from "@/components/GlassLinkButton";
import { GlassSurface } from "@/components/ui/glass";
import { EventPreviewCard } from "@/features/welcome/components/EventPreviewCard";
import { useSession } from "@/hooks/useSession";

export function HeroSection() {
  const session = useSession();

  return (
    <section
      aria-labelledby="hero-heading"
      className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]"
    >
      <div className="flex flex-col items-start gap-6">
        <GlassSurface
          tint={0.3}
          tintColor="99,102,241"
          radius={999}
          className="text-indigo-100"
          contentClassName="px-4 py-1.5 text-sm font-medium"
        >
          Event planning for groups
        </GlassSurface>

        <h1
          id="hero-heading"
          className="text-5xl leading-[1.05] font-semibold tracking-tight text-white sm:text-6xl"
        >
          Plan events together, all in one place.
        </h1>

        <p className="max-w-xl text-lg text-white/70">
          EventHub keeps dates, participants, tasks and conversations together,
          so your group stops juggling five apps and endless message threads.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          {session ? (
            <GlassLinkButton to="/dashboard" variant="solid" size="lg">
              Go to dashboard
              <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden />
            </GlassLinkButton>
          ) : (
            <>
              <GlassLinkButton to="/register" variant="solid" size="lg">
                Create free account
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} aria-hidden />
              </GlassLinkButton>
              <GlassLinkButton to="/login" size="lg">
                I already have an account
              </GlassLinkButton>
            </>
          )}
        </div>
      </div>

      <EventPreviewCard />
    </section>
  );
}
