import {
  Add01Icon,
  Menu01Icon,
  Notification01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Ref } from "react";
import { useMatches } from "react-router";

import { GlassSurface } from "@/components/ui/glass";
import { GlassButton } from "@/components/ui/glass-button";
import { GlassInput } from "@/components/ui/glass-input";
import { UserMenu } from "@/features/dashboard/components/UserMenu";
import { findPageTitle } from "@/features/dashboard/page-title";

interface DashboardTopbarProps {
  /** Opens the navigation drawer (small screens only). */
  onOpenNav: () => void;
  isNavOpen: boolean;
  navButtonRef: Ref<HTMLButtonElement>;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function DashboardTopbar({
  onOpenNav,
  isNavOpen,
  navButtonRef,
  onLogout,
  isLoggingOut,
}: DashboardTopbarProps) {
  const title = findPageTitle(useMatches());

  return (
    <header className="sticky top-4 z-20">
      <GlassSurface
        tint={0.45}
        radius={28}
        className="text-white"
        // Wider left padding once the title, not the menu button, starts the bar.
        contentClassName="flex items-center gap-2 p-2.5 sm:gap-3 lg:pl-6"
      >
        <GlassButton
          ref={navButtonRef}
          aria-label="Open navigation"
          aria-expanded={isNavOpen}
          onClick={onOpenNav}
          className="shrink-0 lg:hidden"
        >
          <HugeiconsIcon icon={Menu01Icon} size={20} aria-hidden />
        </GlassButton>
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold sm:text-2xl">{title}</h1>
        {/* Search, New event and notifications are placeholders until their features exist. */}
        <GlassInput
          type="search"
          disabled
          aria-label="Search events (coming soon)"
          placeholder="Search events"
          icon={<HugeiconsIcon icon={Search01Icon} size={18} aria-hidden />}
          className="hidden w-64 shrink-0 md:block xl:w-80"
        />
        <GlassButton variant="solid" disabled className="shrink-0">
          <span className="flex items-center gap-2">
            <HugeiconsIcon icon={Add01Icon} size={18} aria-hidden />
            <span className="max-sm:sr-only">New event</span>
            <span className="sr-only"> (coming soon)</span>
          </span>
        </GlassButton>
        <GlassButton disabled aria-label="Notifications (coming soon)" className="shrink-0">
          <HugeiconsIcon icon={Notification01Icon} size={20} aria-hidden />
        </GlassButton>
        <UserMenu onLogout={onLogout} isLoggingOut={isLoggingOut} />
      </GlassSurface>
    </header>
  );
}
