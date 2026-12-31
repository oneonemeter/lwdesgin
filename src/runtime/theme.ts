import type { RuntimeThemeName } from "./types";

interface RuntimeThemeTokens {
  panel: string;
  panelBorder: string;
  text: string;
  textDim: string;
  accent: string;
  ok: string;
  warn: string;
  danger: string;
  track: string;
}

/** 大屏运行时主题 token：深色（默认）、浅色、工业风 */
export const RUNTIME_THEME_TOKENS: Record<RuntimeThemeName, RuntimeThemeTokens> = {
  dark: {
    panel: "rgba(8, 24, 48, 0.78)",
    panelBorder: "rgba(64, 150, 255, 0.35)",
    text: "#e6f1ff",
    textDim: "#8fb3d9",
    accent: "#2f9bff",
    ok: "#22c55e",
    warn: "#ffb020",
    danger: "#ff4d4f",
    track: "rgba(255, 255, 255, 0.12)",
  },
  light: {
    panel: "rgba(255, 255, 255, 0.92)",
    panelBorder: "rgba(21, 94, 239, 0.25)",
    text: "#1f2d3d",
    textDim: "#5c6b7a",
    accent: "#1677ff",
    ok: "#16a34a",
    warn: "#d97706",
    danger: "#dc2626",
    track: "rgba(0, 0, 0, 0.08)",
  },
  industrial: {
    panel: "rgba(14, 34, 34, 0.82)",
    panelBorder: "rgba(0, 200, 170, 0.4)",
    text: "#e8fffb",
    textDim: "#9bd8cf",
    accent: "#00c8aa",
    ok: "#2dd4bf",
    warn: "#fbbf24",
    danger: "#f87171",
    track: "rgba(255, 255, 255, 0.1)",
  },
};

/** 转为内联 CSS 变量，供 Viewer 根节点注入 */
export function runtimeThemeVars(theme?: string): Record<string, string> {
  const key = (theme && theme in RUNTIME_THEME_TOKENS
    ? theme
    : "dark") as RuntimeThemeName;
  const tokens = RUNTIME_THEME_TOKENS[key];
  return {
    "--lw-screen-panel": tokens.panel,
    "--lw-screen-panel-border": tokens.panelBorder,
    "--lw-screen-text": tokens.text,
    "--lw-screen-text-dim": tokens.textDim,
    "--lw-screen-accent": tokens.accent,
    "--lw-screen-ok": tokens.ok,
    "--lw-screen-warn": tokens.warn,
    "--lw-screen-danger": tokens.danger,
    "--lw-screen-track": tokens.track,
  };
}
