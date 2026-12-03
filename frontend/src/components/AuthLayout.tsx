import type { ReactNode } from "react";

import { AuthHeader } from "@/components/AuthHeader";
import { BlurIn } from "@/components/BlurIn";
import { GlowBackground } from "@/components/GlowBackground";

interface AuthLayoutProps {
  /** Left column: heading and marketing copy. */
  intro: ReactNode;
  /** Right column: the form card. */
  form: ReactNode;
}

// Shared shell for login and register. Header and background stay still while
// the columns blur in, so switching between the two pages reads as a transition.
export function AuthLayout({ intro, form }: AuthLayoutProps) {
  return (
    <div className="relative isolate min-h-svh px-6">
      <GlowBackground variant="auth" />
      <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-12 pt-8 pb-12">
        <AuthHeader />
        <main className="grid flex-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_32rem] lg:gap-20">
          <BlurIn>{intro}</BlurIn>
          <BlurIn delayed>{form}</BlurIn>
        </main>
      </div>
    </div>
  );
}
