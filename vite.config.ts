import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { lwDesignPluginScan } from "./src/plugin/vitePluginScan.ts";

const base = process.env.VITE_BASE || "/";

export default defineConfig({
  base,
  publicDir: path.resolve(import.meta.dirname, "playground/public"),
  plugins: [
    react(),
    lwDesignPluginScan({
      dir: path.resolve(import.meta.dirname, "playground/public/ext-plugins"),
    }),
  ],
  resolve: {
    alias: {
      "/@": path.resolve(import.meta.dirname, "src"),
      "@": path.resolve(import.meta.dirname, "src"),
      "next/router": path.resolve(import.meta.dirname, "src/shims/next-router.ts"),
      "server/error": path.resolve(import.meta.dirname, "src/shims/server-error.ts"),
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
    port: 5173,
    strictPort: true,
  },
  build: {
    // 演示站点产物独立目录，避免覆盖组件库的 dist
    outDir: "dist-demo",
  },
});
