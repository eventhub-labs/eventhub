import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";
import { Outlet } from "react-router";

import { FormError } from "@/components/FormError";
import { GlowBackground } from "@/components/GlowBackground";
import { GlassSurface } from "@/components/ui/glass";
import { GlassSheet, GlassSheetClose, GlassSheetContent } from "@/components/ui/glass-sheet";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { DashboardTopbar } from "@/features/dashboard/components/DashboardTopbar";
import { SidebarContent } from "@/features/dashboard/components/SidebarContent";

// Frame for every signed-in page: sidebar (a drawer below `lg`), top bar, page content.
export function DashboardLayout() {
  // One logout for the sidebar and the avatar menu, so its error shows in one place.
  const { logout, isPending, error } = useLogout();
  const [isNavOpen, setIsNavOpen] = useState(false);
  const navButtonRef = useRef<HTMLButtonElement>(null);

  // glass-sheet doesn't restore focus. The cleanup runs once the drawer has
  // closed and the page is no longer inert, so focus can land on the button.
  useEffect(() => {
    if (!isNavOpen) return;
    const button = navButtonRef.current;
    return () => button?.focus();
  }, [isNavOpen]);

  const closeNav = () => setIsNavOpen(false);

  return (
    <div className="relative isolate min-h-svh">
      <GlowBackground variant="dashboard" />
      {/* glass-sheet doesn't trap focus either: while the drawer is open the
          page behind it is inert, so Tab and screen readers stay in the drawer. */}
      <div inert={isNavOpen} className="flex gap-4 p-4">
        <aside className="sticky top-4 hidden h-[calc(100svh-2rem)] w-62 shrink-0 self-start lg:block">
          <GlassSurface tint={0.45} radius={28} className="h-full" contentClassName="p-4">
            <SidebarContent onLogout={logout} isLoggingOut={isPending} />
          </GlassSurface>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <DashboardTopbar
            onOpenNav={() => setIsNavOpen(true)}
            isNavOpen={isNavOpen}
            navButtonRef={navButtonRef}
            onLogout={logout}
            isLoggingOut={isPending}
          />
          <FormError message={error ?? undefined} />
          <main className="flex-1 text-white">
            <Outlet />
          </main>
        </div>
      </div>
      <GlassSheet open={isNavOpen} onOpenChange={setIsNavOpen}>
        <GlassSheetContent
          side="left"
          aria-label="Navigation"
          tint={0.45}
          // Floats with the same inset as the desktop sidebar instead of touching the edges.
          className="inset-y-3 left-3 h-auto w-[min(17rem,calc(100vw-1.5rem))]"
        >
          <GlassSheetClose
            // The drawer has no focus handling of its own; start on its close button.
            autoFocus
            aria-label="Close navigation"
            className="absolute top-4 right-4 z-10 flex size-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={20} aria-hidden />
          </GlassSheetClose>
          <SidebarContent onLogout={logout} isLoggingOut={isPending} onNavigate={closeNav} />
        </GlassSheetContent>
      </GlassSheet>
    </div>
  );
}
