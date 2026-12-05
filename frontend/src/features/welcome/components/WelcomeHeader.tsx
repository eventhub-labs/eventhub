import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "react-router";

import { GlassLinkButton } from "@/components/GlassLinkButton";
import { GlassSurface } from "@/components/ui/glass";
import { useSession } from "@/hooks/useSession";

export function WelcomeHeader() {
  const session = useSession();

  return (
    <header className="sticky top-4 z-20">
      <GlassSurface
        tint={0.45}
        radius={999}
        className="text-white"
        contentClassName="flex items-center justify-between py-2 pr-2 pl-4 sm:pl-6"
      >
        <Link
          to="/"
          className="flex items-center gap-2 rounded-md text-lg font-semibold sm:text-xl outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <HugeiconsIcon icon={Calendar03Icon} size={24} aria-hidden />
          <span className="max-[380px]:sr-only">EventHub</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-1 sm:gap-2">
          {session ? (
            <GlassLinkButton to="/dashboard" variant="solid">
              Go to dashboard
            </GlassLinkButton>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-3 py-2 text-sm sm:px-4 font-medium text-white/90 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
              >
                Log in
              </Link>
              <GlassLinkButton to="/register" variant="solid">
                Sign up
              </GlassLinkButton>
            </>
          )}
        </nav>
      </GlassSurface>
    </header>
  );
}
