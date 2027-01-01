import { describe, expect, it } from "vitest";
import type { Edge } from "@antv/x6";
import { needsDragWaypoint } from "/@/components/editor/graph/edgeDrag";

function createFakeEdge(
    sourceCellId: string | null | undefined,
    targetCellId: string | null | undefined,
    vertices: { x: number; y: number }[] = []
): Edge {
    return {
        getSourceCellId: () => sourceCellId ?? null,
        getTargetCellId: () => targetCellId ?? null,
        getVertices: () => vertices,
    } as unknown as Edge;
}

describe("edge dragging", () => {
    it("两端都连接到节点且没有折点需要补折点才能移动", () => {
        expect(needsDragWaypoint(createFakeEdge("n1", "n2"))).toBe(true);
    });

    it("有自由端点时沿用 X6 原生平移，不额外补折点", () => {
        expect(needsDragWaypoint(createFakeEdge("n1", null))).toBe(false);
        expect(needsDragWaypoint(createFakeEdge(null, "n2"))).toBe(false);
        expect(needsDragWaypoint(createFakeEdge(null, null))).toBe(false);
    });

    it("已经存在折点时沿用 X6 原生平移，不重复补折点", () => {
        expect(
            needsDragWaypoint(
                createFakeEdge("n1", "n2", [{ x: 100, y: 100 }])
            )
        ).toBe(false);
    });
});
