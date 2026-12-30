import { defineConfig } from "vitest/config";
import path from "node:path";

const root = import.meta.dirname;

export default defineConfig({
  resolve: {
    alias: {
      "/@": path.resolve(root, "src"),
      "@": path.resolve(root, "src"),
      "next/router": path.resolve(root, "src/shims/next-router.ts"),
      "next/head": path.resolve(root, "src/shims/next-head.ts"),
      "next/app": path.resolve(root, "src/shims/next-app.ts"),
      "next/dynamic": path.resolve(root, "src/shims/next-dynamic.ts"),
      "server/error": path.resolve(root, "src/shims/server-error.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    restoreMocks: true,
  },
});
