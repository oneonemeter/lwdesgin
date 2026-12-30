import { useCallback, useSyncExternalStore } from "react";
import {
  getSelectedViewport3DModel,
  subscribeViewport3DModelSelection,
} from "/@/interface/viewport3dSelection";

/** 订阅指定视口节点当前选中的模型 id（与 3D 视口共享） */
export function useSelectedModelId(nodeId: string | undefined): string | null {
  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      nodeId
        ? subscribeViewport3DModelSelection(nodeId, onStoreChange)
        : () => {},
    [nodeId]
  );
  const getSnapshot = useCallback(
    () => (nodeId ? getSelectedViewport3DModel(nodeId) : null),
    [nodeId]
  );
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
