import { useSyncExternalStore } from "react";
import locale from "./index";

/**
 * 订阅界面语言变化。
 *
 * 调用后组件会在语言切换时自动重渲染，即使组件被 React.memo 包裹；
 * 配合 translate() / intl.get() 可以刷新面板、菜单、工具栏等处的文案。
 */
export function useLocale(): string {
  const instance = locale.intl();
  return useSyncExternalStore(
    instance.subscribe,
    instance.getLang,
    instance.getLang
  );
}
