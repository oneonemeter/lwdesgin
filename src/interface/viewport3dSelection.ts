/**
 * 3D 视口内模型选中状态（设计态）。
 *
 * 视口画布与右侧属性面板编辑器通过该模块共享“当前选中的模型”，
 * 避免把仅用于交互的选中态写进 node.data.values。
 */

type SelectionListener = () => void;

const selectedByNode = new Map<string, string>();
const listenersByNode = new Map<string, Set<SelectionListener>>();

/** 读取指定视口节点当前选中的模型 id */
export function getSelectedViewport3DModel(nodeId: string): string | null {
  return selectedByNode.get(nodeId) ?? null;
}

/** 设置指定视口节点当前选中的模型；null 表示取消选中 */
export function setSelectedViewport3DModel(
  nodeId: string,
  modelId: string | null
): void {
  const current = selectedByNode.get(nodeId) ?? null;
  if (current === modelId) return;
  if (modelId === null) selectedByNode.delete(nodeId);
  else selectedByNode.set(nodeId, modelId);
  listenersByNode.get(nodeId)?.forEach((listener) => listener());
}

/** 订阅指定视口节点的模型选中变化，返回取消订阅函数 */
export function subscribeViewport3DModelSelection(
  nodeId: string,
  listener: SelectionListener
): () => void {
  let listeners = listenersByNode.get(nodeId);
  if (!listeners) {
    listeners = new Set();
    listenersByNode.set(nodeId, listeners);
  }
  listeners.add(listener);
  return () => {
    listeners?.delete(listener);
    if (listeners && listeners.size === 0) {
      listenersByNode.delete(nodeId);
    }
  };
}
