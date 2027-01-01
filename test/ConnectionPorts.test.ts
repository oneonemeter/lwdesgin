import { describe, expect, it } from "vitest";
import type { Cell, Graph, Node } from "@antv/x6";
import {
  findNearestPort,
  setCellPortsVisible,
} from "/@/components/editor/graph/connectionPorts";

interface FakeNodeOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  angle?: number;
}

const PORT_IDS: Record<string, string> = {
  top: "port-top",
  right: "port-right",
  bottom: "port-bottom",
  left: "port-left",
};

function createFakeNode({
  x = 0,
  y = 0,
  width = 100,
  height = 60,
  angle = 0,
}: FakeNodeOptions = {}): Node {
  const layouts: Record<string, { position: { x: number; y: number } }> = {
    top: { position: { x: width / 2, y: 0 } },
    right: { position: { x: width, y: height / 2 } },
    bottom: { position: { x: width / 2, y: height } },
    left: { position: { x: 0, y: height / 2 } },
  };
  const fakeNode = {
    getPorts: () =>
      Object.keys(PORT_IDS).map((group) => ({
        id: PORT_IDS[group],
        group,
      })),
    getPortsPosition: (group: string) => {
      const layout = layouts[group];
      if (!layout) return {};
      return { [PORT_IDS[group]]: layout };
    },
    getBBox: () => ({
      getOrigin: () => ({ x, y }),
      getCenter: () => ({ x: x + width / 2, y: y + height / 2 }),
    }),
    getAngle: () => angle,
  };
  return fakeNode as unknown as Node;
}

describe("connection ports", () => {
  it("按画布坐标选择最近的连接端口", () => {
    const node = createFakeNode({ x: 10, y: 20 });
    expect(findNearestPort(node, { x: 62, y: 18 })).toEqual({
      id: "port-top",
    });
    expect(findNearestPort(node, { x: 112, y: 52 })).toEqual({
      id: "port-right",
    });
    expect(findNearestPort(node, { x: 58, y: 82 })).toEqual({
      id: "port-bottom",
    });
    expect(findNearestPort(node, { x: 11, y: 49 })).toEqual({
      id: "port-left",
    });
  });

  it("节点旋转后按旋转后的端口位置计算最近端口", () => {
    const node = createFakeNode({ angle: 90 });
    // 旋转 90° 后：top 端口到 (80, 30)，right 端口到 (50, 80)
    expect(findNearestPort(node, { x: 80, y: 29 })).toEqual({
      id: "port-top",
    });
    expect(findNearestPort(node, { x: 51, y: 81 })).toEqual({
      id: "port-right",
    });
  });

  it("落点在节点中部时按连线来向选择朝向对方的端口", () => {
    const node = createFakeNode({ x: 0, y: 0, width: 100, height: 60 });
    const center = { x: 50, y: 30 };
    expect(findNearestPort(node, center, { x: -100, y: 30 })).toEqual({
      id: "port-left",
    });
    expect(findNearestPort(node, center, { x: 200, y: 30 })).toEqual({
      id: "port-right",
    });
    expect(findNearestPort(node, center, { x: 50, y: -100 })).toEqual({
      id: "port-top",
    });
    expect(findNearestPort(node, center, { x: 50, y: 200 })).toEqual({
      id: "port-bottom",
    });
  });

  it("落点靠近节点边缘时仍优先选择离落点最近的端口", () => {
    const node = createFakeNode({ x: 0, y: 0, width: 100, height: 60 });
    // 靠近上边但来向来自左侧，应吸附到上端口而不是左端口
    expect(findNearestPort(node, { x: 50, y: 5 }, { x: -200, y: 30 })).toEqual({
      id: "port-top",
    });
    // 节点外的落点按距离选择最近端口
    expect(findNearestPort(node, { x: 120, y: 30 }, { x: 50, y: 30 })).toEqual({
      id: "port-right",
    });
  });

  it("节点没有连接端口时返回 null", () => {
    const node = {
      getPorts: () => [],
      getPortsPosition: () => ({}),
      getBBox: () => ({
        getOrigin: () => ({ x: 0, y: 0 }),
        getCenter: () => ({ x: 0, y: 0 }),
      }),
      getAngle: () => 0,
    } as unknown as Node;
    expect(findNearestPort(node, { x: 0, y: 0 })).toBeNull();
  });

  it("只切换端口 DOM 的可见性，不触碰节点数据", () => {
    const portElements = [
      { style: { visibility: "hidden" } },
      { style: { visibility: "hidden" } },
    ];
    const container = {
      querySelectorAll: (selector: string) =>
        selector === ".x6-port-body" ? portElements : [],
    };
    const graph = {
      findViewByCell: () => ({ container }),
    } as unknown as Graph;
    const cell = { id: "node-1" } as Cell;

    setCellPortsVisible(graph, cell, true);
    expect(portElements.map((el) => el.style.visibility)).toEqual([
      "visible",
      "visible",
    ]);
    setCellPortsVisible(graph, cell, false);
    expect(portElements.map((el) => el.style.visibility)).toEqual([
      "hidden",
      "hidden",
    ]);

    const missingViewGraph = {
      findViewByCell: () => null,
    } as unknown as Graph;
    expect(() =>
      setCellPortsVisible(missingViewGraph, cell, true)
    ).not.toThrow();
  });
});
