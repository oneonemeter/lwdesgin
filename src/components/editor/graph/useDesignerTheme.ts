import { useSyncExternalStore } from "react";
import {
  getDesignerTheme,
  subscribeDesignerTheme,
  type DesignerThemeMode,
} from "./designerTheme";

/** 订阅设计器暗 / 亮皮肤，皮肤切换时组件自动重渲染 */
export function useDesignerTheme(): DesignerThemeMode {
  return useSyncExternalStore(
    subscribeDesignerTheme,
    getDesignerTheme,
    getDesignerTheme
  );
}
