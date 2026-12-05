import { useEffect } from "react";

import { BlurIn } from "@/components/BlurIn";
import { GlowBackground } from "@/components/GlowBackground";
import { restoreOptionalSession } from "@/features/auth/optional-session";
import { FeaturesSection } from "@/features/welcome/components/FeaturesSection";
import { HeroSection } from "@/features/welcome/components/HeroSection";
import { WelcomeFooter } from "@/features/welcome/components/WelcomeFooter";
import { WelcomeHeader } from "@/features/welcome/components/WelcomeHeader";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function WelcomePage() {
  useDocumentTitle("EventHub · Plan events together");

  // Deliberately not a route loader, which would hold the page back until the
  // server answers. The page shows at once, and the header and hero switch to
  // "Go to dashboard" if the refresh cookie turns out to hold a session.
  useEffect(() => {
    void restoreOptionalSession();
  }, []);

  return (
    <div className="relative isolate min-h-svh px-6">
      <GlowBackground />
      <div className="mx-auto flex max-w-6xl flex-col gap-20 pt-4 pb-10">
        <WelcomeHeader />
        {/* Header and background stay still so navigation reads as a content transition, matching AuthLayout. */}
        <main className="flex flex-col gap-24">
          <BlurIn>
            <HeroSection />
          </BlurIn>
          <BlurIn delayed>
            <FeaturesSection />
          </BlurIn>
        </main>
        <WelcomeFooter />
      </div>
    </div>
  );
}
