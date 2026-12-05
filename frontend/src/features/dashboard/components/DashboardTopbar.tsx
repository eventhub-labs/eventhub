import { Menu01Icon, Notification01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Ref } from "react";
import { useMatches } from "react-router";

import { GlassSurface } from "@/components/ui/glass";
import { GlassButton } from "@/components/ui/glass-button";
import { GlassInput } from "@/components/ui/glass-input";
import { NewEventButton } from "@/features/dashboard/components/NewEventButton";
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
        {/* Title and search share the free space. Flex shrinking is weighted by
            size, so the wider search (20rem basis) gives way several times
            faster than the title and stops at 10rem; only then is the title cut. */}
        <h1 className="min-w-0 flex-auto truncate text-xl font-semibold sm:text-2xl">{title}</h1>
        {/* Search, New event and notifications are placeholders until their features exist. */}
        <GlassInput
          type="search"
          disabled
          aria-label="Search events (coming soon)"
          placeholder="Search events"
          // The input's default ~20-character width would overflow a narrowed field.
          size={1}
          icon={<HugeiconsIcon icon={Search01Icon} size={18} aria-hidden />}
          className="hidden min-w-40 basis-80 md:block"
        />
        {/* Below `sm` these two are in the drawer (SidebarContent `showTopbarActions`),
            so the title keeps its room. */}
        <NewEventButton className="shrink-0 max-sm:hidden" />
        <GlassButton
          disabled
          aria-label="Notifications (coming soon)"
          className="shrink-0 max-sm:hidden"
        >
          <HugeiconsIcon icon={Notification01Icon} size={20} aria-hidden />
        </GlassButton>
        <UserMenu onLogout={onLogout} isLoggingOut={isLoggingOut} />
      </GlassSurface>
    </header>
  );
}
