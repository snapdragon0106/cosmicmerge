// Standalone vitest config so tests don't load the dev-server plugins
// (manus runtime, debug collector) from vite.config.ts.
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
    },
  },
  test: {
    include: ["client/src/**/*.test.ts"],
    environment: "node",
  },
});
