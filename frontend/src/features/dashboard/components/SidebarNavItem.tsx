import { HugeiconsIcon } from "@hugeicons/react";
import { NavLink } from "react-router";

import { navRowClasses, type NavItem } from "@/features/dashboard/nav-items";
import { cn } from "@/lib/utils";

interface SidebarNavItemProps {
  item: NavItem;
  /** Called when the link is followed, so the mobile drawer can close. */
  onNavigate?: () => void;
}

export function SidebarNavItem({ item, onNavigate }: SidebarNavItemProps) {
  const icon = <HugeiconsIcon icon={item.icon} size={20} aria-hidden />;

  if (item.to === null) {
    // An <a> without href is a placeholder link: shown, but neither focusable
    // nor clickable until its page exists.
    return (
      <a title="Coming soon" className={cn(navRowClasses, "cursor-not-allowed text-white/40")}>
        {icon}
        {item.label}
        <span className="sr-only"> (coming soon)</span>
      </a>
    );
  }

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          navRowClasses,
          "outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/70",
          isActive
            ? "bg-white/15 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"
            : "text-white/80 hover:bg-white/10 hover:text-white",
        )
      }
    >
      {icon}
      {item.label}
    </NavLink>
  );
}
