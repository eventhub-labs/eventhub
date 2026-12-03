import { ArrowLeft02Icon, Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "react-router";

import { GlassLinkButton } from "@/components/GlassLinkButton";

export function AuthHeader() {
  return (
    <header className="flex items-center justify-between gap-4 text-white">
      <Link
        to="/"
        className="flex items-center gap-2 rounded-md text-xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <HugeiconsIcon icon={Calendar03Icon} size={24} aria-hidden />
        EventHub
      </Link>
      <GlassLinkButton to="/" className="shrink-0">
        <HugeiconsIcon icon={ArrowLeft02Icon} size={16} aria-hidden />
        {/* Same breakpoint as WelcomeHeader: on tiny screens keep the icon only, but still name the link for screen readers. */}
        <span className="whitespace-nowrap max-[380px]:sr-only">Back to home</span>
      </GlassLinkButton>
    </header>
  );
}
