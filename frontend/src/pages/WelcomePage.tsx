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
        <main className="flex flex-col gap-24">
          <HeroSection />
          <FeaturesSection />
        </main>
        <WelcomeFooter />
      </div>
    </div>
  );
}
