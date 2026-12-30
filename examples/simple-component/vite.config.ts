import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { lwDesignAutoPlugins } from "../../src/plugin/vitePluginScan.ts";

const repoRoot = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  root: import.meta.dirname,
  publicDir: false,
  plugins: [react(), lwDesignAutoPlugins({ folders: ["./src/components"] })],
  resolve: {
    alias: {
      lwdesgin: path.resolve(repoRoot, "src/index.ts"),
      "/@": path.resolve(repoRoot, "src"),
      "@": path.resolve(repoRoot, "src"),
      "next/router": path.resolve(repoRoot, "src/shims/next-router.ts"),
      "server/error": path.resolve(repoRoot, "src/shims/server-error.ts"),
    },
  },
  css: {
    preprocessorOptions: {
      less: {
        javascriptEnabled: true,
      },
    },
  },
  server: {
    port: 5180,
    strictPort: true,
    fs: {
      allow: [repoRoot],
    },
  },
});
