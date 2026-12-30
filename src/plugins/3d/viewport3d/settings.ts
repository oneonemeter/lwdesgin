import {
  normalizeViewport3DValues,
  type Viewport3DModelItem,
  type Viewport3DValues,
  type Viewport3DViewState,
} from "/@/interface/viewport3d";

export type { Viewport3DModelItem, Viewport3DValues, Viewport3DViewState };

/** 把 node.data.values 归一化为视口渲染使用的设置。 */
export function readViewport3DSettings(values?: Viewport3DValues | null) {
  return normalizeViewport3DValues(values);
}
