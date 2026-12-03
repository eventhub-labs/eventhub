import { createBrowserRouter } from "react-router";

import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { WelcomePage } from "@/pages/WelcomePage";

// Created once at module level so the router isn't recreated on re-render.
export const router = createBrowserRouter([
  { path: "/", Component: WelcomePage },
  { path: "/login", Component: LoginPage },
  { path: "/register", Component: RegisterPage },
  { path: "*", Component: NotFoundPage },
]);
