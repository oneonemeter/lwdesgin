import { useSyncExternalStore, type CSSProperties } from "react";
import {
  getDesignerTheme,
  subscribeDesignerTheme,
} from "/@/components/editor/graph/designerTheme";
import {
  getActiveRuntimeStore,
  subscribeActiveRuntimeStore,
} from "/@/runtime/activeStore";
import { isRuntimeMode } from "/@/utils/runtimeMode";

function getRuntimeThemeName(): string {
  return getActiveRuntimeStore()?.getPageRuntime().theme ?? "dark";
}

/**
 * 当前 antd 组件应使用的暗色/亮色算法。
 * X6 react-shape 默认对每个节点独立 createRoot，不会继承设计器 / Viewer 根部的
 * ConfigProvider，因此需要在组件内部自行读取主题。
 */
export function useWidgetDark(): boolean {
  const designer = useSyncExternalStore(
    subscribeDesignerTheme,
    getDesignerTheme,
    getDesignerTheme
  );
  const runtimeTheme = useSyncExternalStore(
    subscribeActiveRuntimeStore,
    getRuntimeThemeName,
    () => "dark"
  );
  return isRuntimeMode() ? runtimeTheme !== "light" : designer === "dark";
}

/** 设计态禁用组件交互，把拖拽与框选交还给 X6；运行态恢复交互 */
export function interactionStyle(): CSSProperties {
  return isRuntimeMode()
    ? { pointerEvents: "auto" }
    : { pointerEvents: "none", userSelect: "none" };
}
