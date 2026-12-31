import type { RuntimeStore } from "./store";

let activeRuntimeStore: RuntimeStore | null = null;
const activeListeners = new Set<() => void>();

/** 当前预览会话激活的运行时 store；设计态为 null */
export function getActiveRuntimeStore(): RuntimeStore | null {
  return activeRuntimeStore;
}

/** 切换激活 store，并通知所有已挂载的组件外壳重新连接运行时 */
export function setActiveRuntimeStore(store: RuntimeStore | null) {
  if (activeRuntimeStore === store) return;
  activeRuntimeStore = store;
  activeListeners.forEach((listener) => listener());
}

/** 订阅激活 store 变化（预览开始 / 结束时让组件重新渲染并建立绑定） */
export function subscribeActiveRuntimeStore(listener: () => void) {
  activeListeners.add(listener);
  return () => {
    activeListeners.delete(listener);
  };
}
