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

export const NODE_STYLE_KEYS = [
  "stroke",
  "strokeWidth",
  "fill",
  "fontSize",
  "fontColor",
  "rectType",
  "points",
] as const;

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
      ["stroke", cell.attr("body/stroke")],
      ["strokeWidth", cell.attr("body/strokeWidth")],
      ["fill", cell.attr("body/fill")],
      ["fontSize", cell.attr("text/fontSize")],
      ["fontColor", cell.attr("text/fill")],
      ["rectType", cell.attr("body/rx")],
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
