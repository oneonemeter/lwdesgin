import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import dts from "vite-plugin-dts";

export default defineConfig({
  plugins: [
    react(),
    dts({
      tsconfigPath: path.resolve(import.meta.dirname, "tsconfig.app.json"),
      include: ["src"],
      exclude: ["playground", "src/shims"],
      bundleTypes: false,
    }),
  ],
  resolve: {
    alias: {
      "/@": path.resolve(import.meta.dirname, "src"),
      "@": path.resolve(import.meta.dirname, "src"),
      "next/router": path.resolve(import.meta.dirname, "src/shims/next-router.ts"),
      "next/dynamic": path.resolve(import.meta.dirname, "src/shims/next-dynamic.ts"),
      "next/head": path.resolve(import.meta.dirname, "src/shims/next-head.ts"),
      "next/app": path.resolve(import.meta.dirname, "src/shims/next-app.ts"),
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
  build: {
    // 组件库产物不复制 public 下的演示资源
    copyPublicDir: false,
    lib: {
      entry: path.resolve(import.meta.dirname, "src/index.ts"),
      name: "LWDesign",
      formats: ["es"],
      fileName: () => "index.js",
      cssFileName: "lwdesgin",
    },
    rollupOptions: {
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "antd",
        "@ant-design/icons",
        "@antv/x6",
        "@antv/x6-react-shape",
        // Babylon.js 由使用方按需安装，避免打进组件库主包
        /^@babylonjs\//,
        // ECharts 作为依赖由使用方安装；组件库只保留按需注册代码，不在 dist 内重复打包
        /^echarts(\/|$)/,
        // ECharts 作为依赖由使用方安装；组件库只保留按需注册代码，不在 dist 内重复打包
        /^echarts(\/|$)/,
      ],
    },
  },
});
