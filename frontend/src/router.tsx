import { createBrowserRouter } from "react-router";

import { PageLoader } from "@/components/PageLoader";
import { ProtectedLayout } from "@/features/auth/components/ProtectedLayout";
import { requireSession } from "@/features/auth/require-session";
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
    lazy: {
      Component: async () => (await import("@/pages/LoginPage")).LoginPage,
    },
    // Shown while the page's code downloads on a direct visit or reload.
    hydrateFallbackElement: <PageLoader variant="auth" />,
  },
  {
    path: "/register",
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
    HydrateFallback: PageLoader,
    Component: ProtectedLayout,
    children: [
      {
        path: "/dashboard",
        lazy: {
          Component: async () => (await import("@/pages/DashboardPage")).DashboardPage,
        },
      },
    ],
  },
  { path: "*", Component: NotFoundPage },
]);
