import type { Graph, Node } from "@antv/x6";
import {
  appendViewport3DModel,
  resolveViewport3DDropModelType,
  VIEWPORT3D_SHAPE,
  viewport3DDropPosition,
} from "/@/interface/viewport3d";
import { readViewport3DSettings } from "./settings";
import { translate } from "/@/utils/translate";

interface Point {
  x: number;
  y: number;
}

/** 查找包含指定画布坐标的最上层 3D 视口节点 */
export function findViewport3DNodeAt(graph: Graph, point: Point): Node | null {
  const nodes = graph
    .getNodes()
    .filter((node) => node.shape === VIEWPORT3D_SHAPE);
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index];
    const bbox = node.getBBox();
    if (
      point.x >= bbox.x &&
      point.x <= bbox.x + bbox.width &&
      point.y >= bbox.y &&
      point.y <= bbox.y + bbox.height
    ) {
      return node;
    }
  }
  return null;
}

export interface AddViewport3DModelOptions {
  /** 拖入组件的 shape，用于解析模型类型 */
  shape: string;
  /** 模型名称，默认使用组件名称 */
  name?: string;
  /** 落点（画布坐标），用于换算模型在场景中的 x/z 位置 */
  point: Point;
}

/**
 * 把一个 3D 模型追加到指定 3D 视口节点的模型列表。
 * 返回是否成功添加（shape 不支持或数量达到上限时返回 false）。
 */
export function addModelToViewport3DNode(
  node: Node,
  options: AddViewport3DModelOptions
): boolean {
  const type = resolveViewport3DDropModelType(options.shape);
  if (!type) return false;

  const bbox = node.getBBox();
  const ratioX =
    bbox.width > 0 ? (options.point.x - bbox.x) / bbox.width : 0.5;
  const ratioY =
    bbox.height > 0 ? (options.point.y - bbox.y) / bbox.height : 0.5;
  const { x, z } = viewport3DDropPosition(ratioX, ratioY);

  const data = (node.getData() ?? {}) as LooseObject;
  const current = readViewport3DSettings(data.values);
  if (current.models.length >= current.maxModels) return false;
  const models = appendViewport3DModel(current.models, {
    type,
    name: options.name ?? translate("chiller.name"),
    x,
    z,
    maxModels: current.maxModels,
  });

  // 浅合并 data，只替换 values 中的模型列表，保留节点其它数据
  node.setData(
    { values: { ...(data.values ?? {}), models } },
    { deep: false }
  );
  return true;
}

/**
 * 处理从组件库拖入 3D 视口的模型。
 *
 * 当拖拽的是 3D 模型组件（如冷水机组）且落点在某个 3D 视口节点内时，
 * 将模型追加到该视口的模型列表并返回 true，调用方据此取消创建普通 X6 节点。
 */
export function handleViewport3DDrop(
  graph: Graph,
  droppingNode: Node
): boolean {
  if (!resolveViewport3DDropModelType(droppingNode.shape)) return false;
  const bbox = droppingNode.getBBox();
  const center = {
    x: bbox.x + bbox.width / 2,
    y: bbox.y + bbox.height / 2,
  };
  const viewport = findViewport3DNodeAt(graph, center);
  if (!viewport) return false;
  const data = (droppingNode.getData() ?? {}) as LooseObject;
  const cellName =
    typeof data.cellName === "string" ? data.cellName.trim() : "";
  return addModelToViewport3DNode(viewport, {
    shape: droppingNode.shape,
    name: cellName || undefined,
    point: center,
  });
}
