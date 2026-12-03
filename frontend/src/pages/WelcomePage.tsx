import { BlurIn } from "@/components/BlurIn";
import { GlowBackground } from "@/components/GlowBackground";
import { FeaturesSection } from "@/features/welcome/components/FeaturesSection";
import { HeroSection } from "@/features/welcome/components/HeroSection";
import { WelcomeFooter } from "@/features/welcome/components/WelcomeFooter";
import { WelcomeHeader } from "@/features/welcome/components/WelcomeHeader";

export function WelcomePage() {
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
