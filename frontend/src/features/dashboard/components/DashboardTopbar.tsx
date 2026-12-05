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
        {/* Title and search share the space between the menu button and the
            actions. The title doesn't shrink, so the search narrows first
            (20rem → 10rem). The title's max width leaves room for the search at
            its 10rem minimum plus the 0.75rem gap; past that point the title is cut.
            Letting both shrink would trim the title from the start, because flex
            shrinks every shrinkable item in proportion to its size. */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <h1 className="max-w-full shrink-0 truncate text-xl font-semibold sm:text-2xl md:max-w-[calc(100%-10.75rem)]">
            {title}
          </h1>
          {/* Search, New event and notifications are placeholders until their features exist. */}
          <GlassInput
            type="search"
            disabled
            aria-label="Search events (coming soon)"
            placeholder="Search events"
            // The input's default ~20-character width would overflow a narrowed field.
            size={1}
            icon={<HugeiconsIcon icon={Search01Icon} size={18} aria-hidden />}
            className="ml-auto hidden min-w-40 basis-80 md:block"
          />
        </div>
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
