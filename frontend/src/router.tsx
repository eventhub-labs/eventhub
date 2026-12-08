import { createBrowserRouter } from "react-router";

import { PageLoader } from "@/components/PageLoader";
import { ProtectedLayout } from "@/features/auth/components/ProtectedLayout";
import { redirectIfSignedIn } from "@/features/auth/optional-session";
import { requireSession } from "@/features/auth/require-session";
import type { PageHandle } from "@/features/dashboard/page-title";
import { profileLoader } from "@/features/profile/profile-loader";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { WelcomePage } from "@/pages/WelcomePage";

// Created once at module level so the router isn't recreated on re-render.
// Welcome and 404 stay in the main chunk (welcome is where most visitors land);
// other pages load on demand so the form libraries (zod, react-hook-form)
// aren't downloaded until a form page is opened.
export const router = createBrowserRouter([
  { path: "/", Component: WelcomePage },
  {
    path: "/login",
    // Runs alongside the code download; a signed-in user goes to the dashboard
    // before the form ever shows.
    loader: redirectIfSignedIn,
    lazy: {
      Component: async () => (await import("@/pages/LoginPage")).LoginPage,
    },
    // Shown while the page's code downloads on a direct visit or reload.
    hydrateFallbackElement: <PageLoader variant="auth" />,
  },
  {
    path: "/register",
    loader: redirectIfSignedIn,
    lazy: {
      Component: async () => (await import("@/pages/RegisterPage")).RegisterPage,
    },
    hydrateFallbackElement: <PageLoader variant="auth" />,
  },
  {
    // Pathless guard: every child needs a session. The loader restores it after
    // a reload (PageLoader shows meanwhile, also covering lazy children) or
    // redirects to /login.
    loader: requireSession,
    hydrateFallbackElement: <PageLoader variant="dashboard" />,
    Component: ProtectedLayout,
    children: [
      {
        // Pathless frame (sidebar + top bar); it stays mounted while its pages switch.
        lazy: {
          Component: async () =>
            (await import("@/features/dashboard/components/DashboardLayout")).DashboardLayout,
        },
        children: [
          {
            path: "/dashboard",
            handle: { title: "Home" } satisfies PageHandle,
            lazy: {
              Component: async () => (await import("@/pages/DashboardPage")).DashboardPage,
            },
          },
          {
            path: "/profile",
            handle: { title: "Profile" } satisfies PageHandle,
            // Starts GET /users/me alongside the page's code download.
            loader: profileLoader,
            lazy: {
              Component: async () => (await import("@/pages/ProfilePage")).ProfilePage,
            },
          },
        ],
      },
    ],
  },
  { path: "*", Component: NotFoundPage },
]);
