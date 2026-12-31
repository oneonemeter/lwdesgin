import type { RuntimeThemeName } from "./types";

interface RuntimeThemeTokens {
  bg: string;
  panel: string;
  panelBorder: string;
  text: string;
  textDim: string;
  accent: string;
  fill: string;
  ok: string;
  warn: string;
  danger: string;
  track: string;
}

/** 大屏运行时主题 token：浅色（默认）、深色、工业风 */
export const RUNTIME_THEME_TOKENS: Record<RuntimeThemeName, RuntimeThemeTokens> = {
  dark: {
    bg: "#0b1220",
    panel: "rgba(22, 22, 24, 0.82)",
    panelBorder: "rgba(255, 255, 255, 0.22)",
    text: "#f2f2f2",
    textDim: "#b5b5b5",
    accent: "#e5e5e5",
    fill: "rgba(255, 255, 255, 0.08)",
    ok: "#22c55e",
    warn: "#fbbf24",
    danger: "#f87171",
    track: "rgba(255, 255, 255, 0.14)",
  },
  light: {
    bg: "#f0f0f0",
    panel: "rgba(255, 255, 255, 0.94)",
    panelBorder: "rgba(0, 0, 0, 0.16)",
    text: "#333333",
    textDim: "#666666",
    accent: "#333333",
    fill: "rgba(0, 0, 0, 0.05)",
    ok: "#16a34a",
    warn: "#d97706",
    danger: "#dc2626",
    track: "rgba(0, 0, 0, 0.1)",
  },
  industrial: {
    bg: "#071a18",
    panel: "rgba(16, 34, 32, 0.82)",
    panelBorder: "rgba(0, 200, 170, 0.4)",
    text: "#e8fffb",
    textDim: "#9bd8cf",
    accent: "#00c8aa",
    fill: "rgba(0, 200, 170, 0.12)",
    ok: "#2dd4bf",
    warn: "#fbbf24",
    danger: "#f87171",
    track: "rgba(255, 255, 255, 0.12)",
  },
};

/** 转为内联 CSS 变量，供 Viewer 根节点注入 */
export function runtimeThemeVars(theme?: string): Record<string, string> {
  const key = (theme && theme in RUNTIME_THEME_TOKENS
    ? theme
    : "light") as RuntimeThemeName;
  const tokens = RUNTIME_THEME_TOKENS[key];
  return {
    "--lw-screen-bg": tokens.bg,
    "--lw-screen-panel": tokens.panel,
    "--lw-screen-panel-border": tokens.panelBorder,
    "--lw-screen-text": tokens.text,
    "--lw-screen-text-dim": tokens.textDim,
    "--lw-screen-accent": tokens.accent,
    "--lw-screen-fill": tokens.fill,
    "--lw-screen-ok": tokens.ok,
    "--lw-screen-warn": tokens.warn,
    "--lw-screen-danger": tokens.danger,
    "--lw-screen-track": tokens.track,
  };
}
