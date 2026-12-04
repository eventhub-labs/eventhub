import { createBrowserRouter } from "react-router";

import { PageLoader } from "@/components/PageLoader";
import { ProtectedLayout } from "@/features/auth/components/ProtectedLayout";
import { requireSession } from "@/features/auth/require-session";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { WelcomePage } from "@/pages/WelcomePage";

// Created once at module level so the router isn't recreated on re-render.
export const router = createBrowserRouter([
  { path: "/", Component: WelcomePage },
  { path: "/login", Component: LoginPage },
  { path: "/register", Component: RegisterPage },
  {
    // Pathless guard: every child needs a session. The loader restores it after
    // a reload (PageLoader shows meanwhile) or redirects to /login.
    loader: requireSession,
    HydrateFallback: PageLoader,
    Component: ProtectedLayout,
    children: [{ path: "/dashboard", Component: DashboardPage }],
  },
  { path: "*", Component: NotFoundPage },
]);
