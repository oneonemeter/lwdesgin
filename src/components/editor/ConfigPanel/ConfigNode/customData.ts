import type { Node } from "@antv/x6";
import type { AttributeField } from "/@/components/attrs/core/types";
import { createComponentValues } from "/@/components/attrs/schema/values";

export const NODE_GEOMETRY_KEYS = [
  "name",
  "x",
  "y",
  "width",
  "height",
  "rotation",
] as const;

/**
 * 基础图形合并到「数据」分组中维护的文本/多边形参数。
 * 填充、边框、圆角、不透明度与阴影已统一由基础样式（base*）管理，不再重复输出。
 */
export const NODE_STYLE_KEYS = ["fontSize", "fontColor", "points"] as const;

/** 根据节点当前参数生成自定义数据快照。 */
export function buildNodeCustomData(
  cell: Node,
  fields: AttributeField[]
): Record<string, unknown> {
  const position = cell.position();
  const size = cell.size();
  const data: Record<string, unknown> = {
    name: cell.data?.cellName ?? "",
    x: position.x,
    y: position.y,
    width: size.width,
    height: size.height,
    rotation: cell.getAngle(),
  };

  const defaults = createComponentValues(fields);
  const values = cell.data?.values ?? {};
  fields.forEach((field) => {
    data[field.key] =
      values[field.key] !== undefined ? values[field.key] : defaults[field.key];
  });

  if (cell.data?.editable != null) {
    const styleEntries: Array<[string, unknown]> = [
      ["fontSize", cell.attr("text/fontSize")],
      ["fontColor", cell.attr("text/fill")],
      ["points", cell.attr("body/refPoints")],
    ];
    styleEntries.forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        data[key] = value;
      }
    });
  }

  const extraData = cell.data?.customDataExtra;
  if (extraData && typeof extraData === "object" && !Array.isArray(extraData)) {
    Object.entries(extraData as Record<string, unknown>).forEach(([key, value]) => {
      if (!(key in data)) {
        data[key] = value;
      }
    });
  }

  return data;
}
