import type { Node } from "@antv/x6";
import { describe, expect, it } from "vitest";
import type { AttributeField } from "/@/components/attrs/core/types";
import { buildNodeCustomData, NODE_STYLE_KEYS } from "/@/components/editor/ConfigPanel/ConfigNode/customData";

const createNode = (editable: boolean): Node =>
  ({
    position: () => ({ x: 12, y: 34 }),
    size: () => ({ width: 56, height: 78 }),
    getAngle: () => 15,
    data: {
      cellName: "节点",
      values: { title: "真实标题" },
      ...(editable ? { editable: true } : {}),
    },
    attr: (path: string) =>
      ({
        "body/stroke": "#ff0000",
        "body/strokeWidth": 3,
        "body/fill": "#00ff00",
        "text/fontSize": 20,
        "text/fill": "#0000ff",
        "body/rx": 15,
        "body/refPoints": "0,0 1,1",
      }[path]),
  }) as unknown as Node;

const fields: AttributeField[] = [
  {
    key: "title",
    label: "图表标题",
    type: "textInput",
    defaultValue: "默认标题",
  },
];

describe("node custom data", () => {
  it("生成当前节点参数快照", () => {
    expect(buildNodeCustomData(createNode(true), fields)).toEqual({
      name: "节点",
      x: 12,
      y: 34,
      width: 56,
      height: 78,
      rotation: 15,
      title: "真实标题",
      fontSize: 20,
      fontColor: "#0000ff",
      points: "0,0 1,1",
    });
  });

  it("原生图形节点才包含文本与多边形数据", () => {
    expect(buildNodeCustomData(createNode(false), fields)).toEqual({
      name: "节点",
      x: 12,
      y: 34,
      width: 56,
      height: 78,
      rotation: 15,
      title: "真实标题",
    });
  });

  it("基础图形数据只保留文本与多边形参数，不再重复旧样式键", () => {
    expect([...NODE_STYLE_KEYS]).toEqual(["fontSize", "fontColor", "points"]);
  });

  it("保留没有对应节点参数的自定义数据", () => {
    const node = createNode(false);
    (node.data as Record<string, unknown>).customDataExtra = {
      extraValue: 123,
    };
    expect(buildNodeCustomData(node, fields)).toMatchObject({
      title: "真实标题",
      extraValue: 123,
    });
  });
});
