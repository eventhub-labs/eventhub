import { Calendar03Icon, Logout03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "react-router";

import { EventSearch } from "@/features/dashboard/components/EventSearch";
import { NewEventButton } from "@/features/dashboard/components/NewEventButton";
import { SidebarNavItem } from "@/features/dashboard/components/SidebarNavItem";
import {
  mainNavItems,
  navRowClasses,
  notificationsNavItem,
  settingsNavItem,
} from "@/features/dashboard/nav-items";
import { cn } from "@/lib/utils";

interface SidebarContentProps {
  onLogout: () => void;
  isLoggingOut: boolean;
  /** Called when a link is followed, so the mobile drawer can close. */
  onNavigate?: () => void;
  /**
   * Drawer only: also shows the top bar controls that the top bar hides to
   * leave room for the page title: search below `md`, New event and
   * notifications below `sm`.
   */
  showTopbarActions?: boolean;
}

// Shared by the desktop sidebar and the mobile drawer.
export function SidebarContent({
  onLogout,
  isLoggingOut,
  onNavigate,
  showTopbarActions = false,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col gap-8 text-white">
      <Link
        to="/dashboard"
        onClick={onNavigate}
        className="flex items-center gap-2 self-start rounded-md px-3 pt-2 text-xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <HugeiconsIcon icon={Calendar03Icon} size={26} aria-hidden />
        EventHub
      </Link>
      {showTopbarActions && (
        <div className="flex flex-col gap-3 md:hidden">
          <EventSearch />
          <NewEventButton className="w-full sm:hidden" />
        </div>
      )}
      <nav aria-label="Main" className="flex flex-1 flex-col gap-4">
        <ul className="flex flex-col gap-1">
          {mainNavItems.map((item) => (
            <li key={item.label}>
              <SidebarNavItem item={item} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
        <ul className="mt-auto flex flex-col gap-1 border-t border-white/15 pt-4">
          {showTopbarActions && (
            <li className="sm:hidden">
              <SidebarNavItem item={notificationsNavItem} onNavigate={onNavigate} />
            </li>
          )}
          <li>
            <SidebarNavItem item={settingsNavItem} onNavigate={onNavigate} />
          </li>
          <li>
            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              className={cn(
                navRowClasses,
                "text-white/80 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-60",
              )}
            >
              <HugeiconsIcon icon={Logout03Icon} size={20} aria-hidden />
              {isLoggingOut ? "Logging out…" : "Log out"}
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
