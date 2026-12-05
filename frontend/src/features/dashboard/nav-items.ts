import {
  Calendar01Icon,
  CheckmarkSquare02Icon,
  Clock01Icon,
  Home01Icon,
  Mail01Icon,
  Message01Icon,
  Notification01Icon,
  Settings01Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

export interface NavItem {
  label: string;
  icon: IconSvgElement;
  /** Null while the page doesn't exist yet; the item shows as "coming soon". */
  to: string | null;
  /**
   * Active only on exactly `to`. By default an item also stays active on the
   * pages below it (e.g. "My events" on `/events/123`).
   */
  end?: boolean;
}

export const mainNavItems: readonly NavItem[] = [
  // The dashboard root: pages nested under it later shouldn't light up Home too.
  { label: "Home", icon: Home01Icon, to: "/dashboard", end: true },
  { label: "My events", icon: Calendar01Icon, to: null },
  { label: "Invitations", icon: Mail01Icon, to: null },
  { label: "Calendar", icon: Clock01Icon, to: null },
  { label: "Tasks", icon: CheckmarkSquare02Icon, to: null },
  { label: "Messages", icon: Message01Icon, to: null },
];

export const settingsNavItem: NavItem = { label: "Settings", icon: Settings01Icon, to: null };

/** In the drawer on phones, where the top bar has no room for its bell. */
export const notificationsNavItem: NavItem = {
  label: "Notifications",
  icon: Notification01Icon,
  to: null,
};

/** Shared by nav links and the Log out button so the sidebar rows line up. */
export const navRowClasses =
  "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium";
