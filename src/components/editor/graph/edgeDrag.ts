import type { Edge, EdgeView, Graph } from "@antv/x6";

type EdgeTerminals = Pick<
    Edge,
    "getSourceCellId" | "getTargetCellId" | "getVertices"
>;

/**
 * 判断拖动边时是否需要先补一个折点。
 * X6 的边平移（`Edge.translate`）只会移动自由端点与已有折点；两端都连接在节点/端口上
 * 且没有折点的边平移后几何不会变化，因此需要补一个折点才能跟随鼠标移动。
 */
export function needsDragWaypoint(edge: EdgeTerminals): boolean {
    return (
        Boolean(edge.getSourceCellId()) &&
        Boolean(edge.getTargetCellId()) &&
        edge.getVertices().length === 0
    );
}

/**
 * draw.io 风格的边拖动：拖动已连接两端的边时，在按下位置（边路径上的最近点）补一个折点，
 * 之后随鼠标平移该折点，两端仍保持吸附在节点/端口上。
 */
export function setupEdgeDrag(graph: Graph): () => void {
    let press: { edge: Edge; x: number; y: number } | null = null;

    const handleEdgeMouseDown = (args: LooseObject) => {
        const { edge, x, y } = args as {
            edge?: Edge;
            x?: number;
            y?: number;
        };
        if (!edge || typeof x !== "number" || typeof y !== "number") {
            press = null;
            return;
        }
        press = { edge, x, y };
    };

    const handleEdgeMove = (args: LooseObject) => {
        const { edge, view, x, y } = args as {
            edge?: Edge;
            view?: EdgeView;
            x?: number;
            y?: number;
        };
        const start = press && press.edge === edge ? press : null;
        press = null;
        if (!edge || !view || typeof x !== "number" || typeof y !== "number") {
            return;
        }
        if (!needsDragWaypoint(edge)) return;
        const anchor = start ? { x: start.x, y: start.y } : { x, y };
        const closest = view.getClosestPoint?.(anchor);
        const point = closest
            ? { x: closest.x, y: closest.y }
            : anchor;
        edge.appendVertex(point, { ui: true });
    };

    graph.on("edge:mousedown", handleEdgeMouseDown);
    graph.on("edge:move", handleEdgeMove);

    return () => {
        press = null;
        graph.off("edge:mousedown", handleEdgeMouseDown);
        graph.off("edge:move", handleEdgeMove);
    };
}
