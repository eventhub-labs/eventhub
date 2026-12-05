import {
  ArrowDown01Icon,
  Logout03Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useNavigate } from "react-router";

import {
  GlassDropdownContent,
  GlassDropdownItem,
  GlassDropdownMenu,
  GlassDropdownSeparator,
  GlassDropdownTrigger,
} from "@/components/ui/glass-dropdown-menu";
import { getInitials } from "@/features/dashboard/user-initials";
import { useSession } from "@/hooks/useSession";

interface UserMenuProps {
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function UserMenu({ onLogout, isLoggingOut }: UserMenuProps) {
  const session = useSession();
  const navigate = useNavigate();

  // ProtectedLayout doesn't render the frame without a session; this only narrows the type.
  if (!session) return null;

  const { user } = session;
  const fullName = [user.name, user.surname]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  const displayName = fullName || user.username;

  return (
    <GlassDropdownMenu>
      <GlassDropdownTrigger
        aria-label={`Account menu for ${displayName}`}
        // No vertical padding: the 40 px avatar is the button's height, like the
        // other top bar controls. Right padding only next to the chevron (sm+).
        className="group flex shrink-0 items-center gap-1 rounded-full sm:pr-1 focus-visible:ring-2 focus-visible:ring-white/70 hover:brightness-125 transition"
      >
        <span
          aria-hidden
          className="flex size-10 items-center justify-center rounded-full bg-indigo-500 text-sm font-semibold text-white shadow-[inset_0_1px_1px_rgb(255_255_255/0.4)]"
        >
          {getInitials(user)}
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={16}
          aria-hidden
          // Hidden on phones to leave room for the page title.
          className="text-white/80 transition-transform group-aria-expanded:rotate-180 max-sm:hidden"
        />
      </GlassDropdownTrigger>
      <GlassDropdownContent align="end" className="w-64">
        <div className="px-4 py-2">
          <p className="truncate text-sm font-semibold text-white">
            {displayName}
          </p>
          <p className="truncate text-xs text-white/55">{user.email}</p>
        </div>
        <GlassDropdownSeparator />
        <GlassDropdownItem onClick={() => navigate("/profile")}>
          <HugeiconsIcon icon={UserIcon} size={18} aria-hidden />
          Profile
        </GlassDropdownItem>
        <GlassDropdownItem onClick={onLogout} disabled={isLoggingOut}>
          <HugeiconsIcon icon={Logout03Icon} size={18} aria-hidden />
          {isLoggingOut ? "Logging out…" : "Log out"}
        </GlassDropdownItem>
      </GlassDropdownContent>
    </GlassDropdownMenu>
  );
}
