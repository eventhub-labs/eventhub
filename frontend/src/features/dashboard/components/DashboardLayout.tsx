import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";

import { FormError } from "@/components/FormError";
import { GlowBackground } from "@/components/GlowBackground";
import { GlassSurface } from "@/components/ui/glass";
import { GlassSheet, GlassSheetClose, GlassSheetContent } from "@/components/ui/glass-sheet";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { DashboardTopbar } from "@/features/dashboard/components/DashboardTopbar";
import { SidebarContent } from "@/features/dashboard/components/SidebarContent";

// Tailwind's `lg`: from here on the sidebar is always shown, so the drawer has no use.
const DESKTOP_QUERY = "(min-width: 64rem)";

// Frame for every signed-in page: sidebar (a drawer below `lg`), top bar, page content.
export function DashboardLayout() {
  // One logout for the sidebar and the avatar menu, so its error shows in one place.
  const { logout, isPending, error } = useLogout();
  const location = useLocation();
  // The drawer belongs to the page (history entry) it was opened on, so Back,
  // Forward or Android's back gesture close it too. Cleared rather than only
  // compared, so returning to that entry later doesn't reopen it. Set during
  // render (React's "adjusting state when a prop changes" pattern) so the
  // drawer is never shown over the new page, not even for one frame.
  const [navOpenedAt, setNavOpenedAt] = useState<string | null>(null);
  if (navOpenedAt !== null && navOpenedAt !== location.key) setNavOpenedAt(null);
  const isNavOpen = navOpenedAt === location.key;
  const setNavOpen = (open: boolean) => setNavOpenedAt(open ? location.key : null);
  const navButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // glass-sheet has no focus handling: move focus into the drawer on open and
  // back to the menu button on close. An effect rather than `autoFocus`, which
  // wouldn't fire when the drawer is reopened during its exit animation (its
  // close button is still mounted then). The cleanup runs once the page is no
  // longer inert, so focus can land on the button.
  useEffect(() => {
    if (!isNavOpen) return;
    closeButtonRef.current?.focus();
    const button = navButtonRef.current;
    return () => button?.focus();
  }, [isNavOpen]);

  // Widened to desktop with the drawer open: it would cover the sidebar and
  // keep the page inert.
  useEffect(() => {
    if (!isNavOpen) return;
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const closeOnDesktop = () => {
      if (desktop.matches) setNavOpenedAt(null);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [isNavOpen]);

  // A link closes the drawer on click rather than once the location changes,
  // which for a page still downloading its code would be a moment later.
  const closeNav = () => setNavOpen(false);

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
            onOpenNav={() => setNavOpen(true)}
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
      <GlassSheet open={isNavOpen} onOpenChange={setNavOpen}>
        <GlassSheetContent
          side="left"
          aria-label="Navigation"
          tint={0.45}
          // Floats with the same inset as the desktop sidebar instead of touching the edges.
          className="inset-y-3 left-3 h-auto w-[min(17rem,calc(100vw-1.5rem))]"
        >
          <GlassSheetClose
            ref={closeButtonRef}
            aria-label="Close navigation"
            className="absolute top-4 right-4 z-10 flex size-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={20} aria-hidden />
          </GlassSheetClose>
          <SidebarContent
            onLogout={logout}
            isLoggingOut={isPending}
            onNavigate={closeNav}
            showTopbarActions
          />
        </GlassSheetContent>
      </GlassSheet>
    </div>
  );
}
