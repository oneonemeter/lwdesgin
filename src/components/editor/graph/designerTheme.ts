import type { Graph } from "@antv/x6";
import type { BackgroundOptions } from "@antv/x6/lib/registry/background";

/** 设计画布默认浅色底（页面配置默认值） */
export const DESIGNER_LIGHT_BG = "#f0f0f0";
/** 暗色皮肤下的设计画布底色 */
export const DESIGNER_DARK_BG = "#141414";

export type DesignerThemeMode = "light" | "dark";

const themeListeners = new Set<() => void>();

/** 当前设计器是否处于暗色皮肤 */
export function isDesignerDark(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.dataset.lwTheme === "dark"
  );
}

/** 读取当前设计器皮肤，供 useSyncExternalStore 使用 */
export function getDesignerTheme(): DesignerThemeMode {
  return isDesignerDark() ? "dark" : "light";
}

/** 订阅设计器皮肤切换 */
export function subscribeDesignerTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

/** 设置设计器皮肤并通知订阅者（属性面板据此刷新背景色展示等） */
export function setDesignerTheme(mode: DesignerThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.lwTheme = mode;
  themeListeners.forEach((listener) => listener());
}

/**
 * 解析设计画布背景。
 * 暗色皮肤下页面仍保存着默认浅色底（#f0f0f0），重绘背景时统一替换为深色底，
 * 避免切换选中节点、切换页面等触发属性面板重绘后画布突然变白；用户自定义的
 * 背景色与背景图保持不变。
 */
export function resolveDesignerBackground(
  background?: BackgroundOptions
): BackgroundOptions {
  const next: BackgroundOptions = { ...(background || {}) };
  const color =
    typeof next.color === "string" ? next.color.trim().toLowerCase() : "";
  if (isDesignerDark()) {
    if (!color || color === DESIGNER_LIGHT_BG) {
      next.color = DESIGNER_DARK_BG;
    }
  } else if (!color) {
    next.color = DESIGNER_LIGHT_BG;
  }
  return next;
}

/** 按当前皮肤绘制设计画布背景 */
export function drawDesignerBackground(
  graph: Graph,
  background?: BackgroundOptions
): void {
  graph.drawBackground(resolveDesignerBackground(background));
}
