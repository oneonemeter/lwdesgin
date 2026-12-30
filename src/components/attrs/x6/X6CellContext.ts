import { createContext, useContext } from "react";
import type { Cell } from "@antv/x6";

/** X6 属性面板向复杂编辑器暴露当前编辑的节点/边 */
export const X6CellContext = createContext<Cell | null>(null);

/** 读取当前属性面板正在编辑的 X6 Cell；独立使用编辑器时返回 null */
export function useX6Cell(): Cell | null {
  return useContext(X6CellContext);
}
