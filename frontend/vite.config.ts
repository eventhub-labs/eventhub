import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";
import path from "path";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    // Each project inherits the settings above (plugins, alias) and adds its own.
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          exclude: [...configDefaults.exclude, "src/**/*.integration.test.ts"],
          // Fixed value so tests don't depend on the developer's (uncommitted) .env.
          env: { VITE_API_URL: "http://api.test" },
          // Tests stub global fetch; undo it before every test so a stub can't leak.
          unstubGlobals: true,
        },
      },
      {
        test: {
          // Talks to the real backend, so it's run on demand, not by `pnpm test`.
          // VITE_API_URL comes from .env, the same as for `pnpm dev`.
          name: "integration",
          include: ["src/**/*.integration.test.ts"],
        },
      },
    ],
  },
});
