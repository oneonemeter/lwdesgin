import type { Cell, EdgeView, Graph, Node } from "@antv/x6";

const PORT_BODY_SELECTOR = ".x6-port-body";
const ARROW_TOOL_SELECTOR =
    '[data-tool-name="source-arrowhead"], [data-tool-name="target-arrowhead"]';
/** 选中边时展示的端点手柄工具组名（与双击边添加的折点工具共用） */
const EDGE_TOOL_GROUP = "lw-edge-tools";
/** 可见端口周围额外可点击半径（px），避免 8px 小圆点难以点中 / 被连线挡住 */
const PORT_HIT_PADDING = 8;

interface GraphPoint {
    x: number;
    y: number;
}

interface PortLike {
    id?: string;
    group?: string;
}

/**
 * draw.io 风格的连接端口交互：
 * - 悬停或选中节点时显示其连接端口；拖拽连线期间显示所有节点的连接端口；
 * - 拖拽连线（含从已有边端点重连）接近目标节点时自动吸附，并在释放时落到最近端口；
 * - 选中边时显示端点箭头工具，可直接拖动端点重新连接。
 */
export function findNearestPort(
    node: Node,
    point: GraphPoint,
    toward?: GraphPoint | null
): { id: string } | null {
    const ports = node.getPorts() as PortLike[];
    if (!ports?.length) return null;

    const centers: { id: string; x: number; y: number }[] = [];
    ports.forEach((port) => {
        if (!port.id || !port.group) return;
        const center = getPortCenter(node, port.id, port.group);
        if (center) centers.push({ id: port.id, x: center.x, y: center.y });
    });
    if (!centers.length) return null;

    const bbox = node.getBBox();
    const origin = bbox.getOrigin();
    const center = bbox.getCenter();
    const halfW = Math.max(0, center.x - origin.x);
    const halfH = Math.max(0, center.y - origin.y);
    const inside =
        point.x >= origin.x &&
        point.x <= origin.x + halfW * 2 &&
        point.y >= origin.y &&
        point.y <= origin.y + halfH * 2;
    // 落点在节点中部（各端口距离相近）时，按连线来向选择朝向对方的端口
    const nearCenter =
        inside &&
        Math.abs(point.x - center.x) <= halfW * 0.35 &&
        Math.abs(point.y - center.y) <= halfH * 0.35;
    if (nearCenter && toward) {
        const tx = toward.x - center.x;
        const ty = toward.y - center.y;
        if (tx !== 0 || ty !== 0) {
            let best: { id: string; x: number; y: number } | null = null;
            let bestScore = Number.NEGATIVE_INFINITY;
            centers.forEach((port) => {
                const dx = port.x - center.x;
                const dy = port.y - center.y;
                const norm = Math.hypot(dx, dy) || 1;
                const score = (dx * tx + dy * ty) / norm;
                if (score > bestScore + 1e-6) {
                    bestScore = score;
                    best = port;
                }
            });
            if (best) return { id: (best as { id: string }).id };
        }
    }

    let nearest: { id: string } | null = null;
    let minDistance = Number.POSITIVE_INFINITY;
    centers.forEach((port) => {
        const dx = port.x - point.x;
        const dy = port.y - point.y;
        const distance = dx * dx + dy * dy;
        if (distance < minDistance) {
            minDistance = distance;
            nearest = { id: port.id };
        }
    });

    return nearest;
}

/** 计算端口在画布坐标系中的中心点（与 X6 端口连接点计算保持一致）。 */
function getPortCenter(
    node: Node,
    portId: string,
    group: string
): GraphPoint | null {
    const layouts = node.getPortsPosition(group);
    const layout = layouts?.[portId];
    if (!layout?.position) return null;
    const bbox = node.getBBox();
    const origin = bbox.getOrigin();
    let x = origin.x + layout.position.x;
    let y = origin.y + layout.position.y;
    const angle = node.getAngle();
    if (angle) {
        // 与 X6 Node.getConnectionPoint 的端口旋转计算保持一致
        const center = bbox.getCenter();
        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const dx = x - center.x;
        const dy = y - center.y;
        x = center.x + dx * cos - dy * sin;
        y = center.y + dy * cos + dx * sin;
    }
    return { x, y };
}

/** 显示/隐藏指定节点的连接端口（只改 DOM 样式，不写入节点数据）。 */
export function setCellPortsVisible(
    graph: Graph,
    cell: Cell,
    visible: boolean
): void {
    const container = graph.findViewByCell(cell)?.container;
    if (!container) return;
    const elements = container.querySelectorAll(PORT_BODY_SELECTOR);
    elements.forEach((element) => {
        (element as SVGElement).style.visibility = visible ? "visible" : "hidden";
    });
}

/**
 * 绑定连接端口交互，返回解绑函数。
 * 仅用于设计器画布，预览（Viewer）不调用，因此预览下不会出现端口。
 */
export function setupConnectionPorts(graph: Graph): () => void {
    let connecting = false;
    let relaying = false;
    let hoveredNode: Node | null = null;
    let hoveredEdge: Cell | null = null;
    let removeMouseUpListener: (() => void) | null = null;
    let rafId: number | null = null;
    const vertexToolEdges = new WeakSet<Cell>();
    const edgeToolSignatures = new WeakMap<Cell, string>();
    // 缓存节点到端口 DOM 的映射，避免每次选中变化都重新遍历/查询 DOM
    const portCache = new WeakMap<
        Cell,
        { container: Element; elements: SVGElement[] }
    >();
    const visibleState = new WeakMap<Cell, boolean>();

    const resolvePortElements = (
        cell: Cell
    ): { elements: SVGElement[]; fresh: boolean } => {
        const container = graph.findViewByCell(cell)?.container;
        if (!container) {
            portCache.delete(cell);
            return { elements: [], fresh: false };
        }
        const cached = portCache.get(cell);
        if (
            cached &&
            cached.container === container &&
            cached.elements.length > 0 &&
            cached.elements.every((element) => element.isConnected)
        ) {
            return { elements: cached.elements, fresh: false };
        }
        const elements = Array.from(
            container.querySelectorAll(PORT_BODY_SELECTOR)
        ) as SVGElement[];
        if (elements.length) {
            portCache.set(cell, { container, elements });
        } else {
            portCache.delete(cell);
        }
        return { elements, fresh: true };
    };

    const applyVisibility = (
        cell: Cell,
        visible: boolean,
        elements: SVGElement[],
        fresh: boolean
    ) => {
        if (!fresh && visibleState.get(cell) === visible) return;
        const value = visible ? "visible" : "hidden";
        elements.forEach((element) => {
            if (element.style.visibility !== value) {
                element.style.visibility = value;
            }
        });
        visibleState.set(cell, visible);
    };

    /** 维护选中边的端点箭头工具 / 双击添加的折点工具 */
    const syncEdgeTools = (selected: Cell[]) => {
        const selectedSet = new Set(selected);
        (graph.getEdges?.() ?? []).forEach((edge) => {
            const isSelected = selectedSet.has(edge);
            const isHovered = hoveredEdge === edge;
            if (!isSelected && !isHovered) {
                vertexToolEdges.delete(edge);
            }
            const items: (string | { name: string; args?: LooseObject })[] = [];
            if (isSelected) {
                items.push(
                    {
                        name: "source-arrowhead",
                        args: {
                            attrs: {
                                fill: "#5F95FF",
                                stroke: "#ffffff",
                                "stroke-width": 2,
                            },
                        },
                    },
                    {
                        name: "target-arrowhead",
                        args: {
                            attrs: {
                                fill: "#5F95FF",
                                stroke: "#ffffff",
                                "stroke-width": 2,
                            },
                        },
                    }
                );
            }
            if (
                vertexToolEdges.has(edge) &&
                (isHovered || isSelected)
            ) {
                items.push("vertices");
            }
            const signature = items
                .map((item) =>
                    typeof item === "string" ? item : String(item.name)
                )
                .join(",");
            if (edgeToolSignatures.get(edge) === signature) return;
            edgeToolSignatures.set(edge, signature);
            if (items.length) {
                edge.setTools(
                    { name: EDGE_TOOL_GROUP, items },
                    { ui: true }
                );
            } else if (edge.hasTools(EDGE_TOOL_GROUP)) {
                edge.setTools(null, { ui: true });
            }
        });
    };

    const refresh = () => {
        rafId = null;
        const selected = graph.getSelectedCells();
        const selectedIds = new Set(selected.map((cell) => cell.id));
        graph.getNodes().forEach((node) => {
            const { elements, fresh } = resolvePortElements(node);
            if (!elements.length) return;
            applyVisibility(
                node,
                connecting || selectedIds.has(node.id) || hoveredNode === node,
                elements,
                fresh
            );
        });
        syncEdgeTools(selected);
    };

    const scheduleRefresh = () => {
        if (rafId != null) return;
        rafId = window.requestAnimationFrame(() => {
            rafId = null;
            refresh();
        });
    };

    const flushRefresh = () => {
        if (rafId != null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
        refresh();
    };

    const endConnecting = () => {
        if (!connecting) return;
        connecting = false;
        flushRefresh();
    };

    const handleSelectionChange = () => {
        // 连线过程中保持所有端口可见，等连线结束后再按选中态刷新
        if (connecting) return;
        scheduleRefresh();
    };

    const handleNodeMouseEnter = (args: LooseObject) => {
        const cell = args?.cell as Node | undefined;
        if (!cell || hoveredNode === cell) return;
        hoveredNode = cell;
        scheduleRefresh();
    };

    const handleNodeMouseLeave = (args: LooseObject) => {
        const cell = args?.cell as Node | undefined;
        if (!cell || hoveredNode !== cell) return;
        hoveredNode = null;
        scheduleRefresh();
    };

    const handleEdgeMouseEnter = (args: LooseObject) => {
        const cell = args?.cell as Cell | undefined;
        if (!cell || hoveredEdge === cell) return;
        hoveredEdge = cell;
        syncEdgeTools(graph.getSelectedCells());
    };

    const handleEdgeMouseLeave = (args: LooseObject) => {
        const cell = args?.cell as Cell | undefined;
        if (!cell) return;
        if (hoveredEdge === cell) hoveredEdge = null;
        const selected = graph.getSelectedCells();
        if (!selected.includes(cell)) {
            vertexToolEdges.delete(cell);
        }
        syncEdgeTools(selected);
    };

    const handleEdgeDblClick = (args: LooseObject) => {
        const cell = args?.cell as Cell | undefined;
        if (!cell) return;
        vertexToolEdges.add(cell);
        syncEdgeTools(graph.getSelectedCells());
    };

    const handleEdgeRemoved = (args: LooseObject) => {
        const cell = args?.cell as Cell | undefined;
        if (!cell) return;
        if (hoveredEdge === cell) hoveredEdge = null;
        edgeToolSignatures.delete(cell);
        vertexToolEdges.delete(cell);
    };

    const handlePortMouseDown = () => {
        if (connecting) return;
        connecting = true;
        flushRefresh();
        if (removeMouseUpListener) return;

        const onMouseUp = () => {
            window.removeEventListener("mouseup", onMouseUp, true);
            removeMouseUpListener = null;
            // X6 在本次 mouseup 中完成连线与 edge:connected 事件，事件分发结束后再刷新端口
            window.setTimeout(endConnecting, 0);
        };
        removeMouseUpListener = () => {
            window.removeEventListener("mouseup", onMouseUp, true);
        };
        window.addEventListener("mouseup", onMouseUp, true);
    };

    const handleEdgeConnected = (args: LooseObject) => {
        const { edge, type, currentCell, currentPoint, view, e } = args;
        if (!edge || !currentCell || !currentCell.isNode()) return;

        let point: GraphPoint | null = currentPoint ?? null;
        if (e && typeof e.clientX === "number" && typeof e.clientY === "number") {
            point = graph.clientToLocal(e.clientX, e.clientY);
        }
        // 拿不到指针位置（如通过数据连接）时保留 X6 原生吸附结果
        if (!point) return;

        // 连线另一端的位置：落点在节点中部时用于选择朝向对方的端口
        const otherTerminal = (
            type === "source" ? edge.getTarget() : edge.getSource()
        ) as { cell?: string; x?: number; y?: number } | undefined;
        let toward: GraphPoint | null = null;
        if (otherTerminal?.cell) {
            const otherCell = graph.getCellById(otherTerminal.cell);
            if (otherCell?.isNode?.()) {
                const center = otherCell.getBBox().getCenter();
                toward = { x: center.x, y: center.y };
            }
        } else if (
            typeof otherTerminal?.x === "number" &&
            typeof otherTerminal?.y === "number"
        ) {
            toward = { x: otherTerminal.x, y: otherTerminal.y };
        }
        if (!toward) {
            const edgeView = view as EdgeView | undefined;
            toward =
                (type === "source"
                    ? edgeView?.targetPoint
                    : edgeView?.sourcePoint) ?? null;
        }

        const nearest = findNearestPort(currentCell, point, toward);
        if (!nearest) return;

        const terminal = { cell: currentCell.id, port: nearest.id };
        if (type === "source") {
            edge.setSource(terminal);
        } else {
            edge.setTarget(terminal);
        }
    };

    const getVisiblePortAtPoint = (
        clientX: number,
        clientY: number
    ): SVGElement | null => {
        if (!container) return null;
        const ports = container.querySelectorAll<SVGElement>(
            `${PORT_BODY_SELECTOR}[magnet]`
        );
        let result: SVGElement | null = null;
        let minDistance = Number.POSITIVE_INFINITY;
        ports.forEach((port) => {
            if (port.getAttribute("magnet") === "false") return;
            const style = window.getComputedStyle(port);
            if (style.visibility === "hidden" || style.display === "none") {
                return;
            }
            const rect = port.getBoundingClientRect();
            if (rect.width <= 0 && rect.height <= 0) return;
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const radius =
                Math.max(rect.width, rect.height) / 2 + PORT_HIT_PADDING;
            const distance = Math.hypot(clientX - cx, clientY - cy);
            if (distance <= radius && distance < minDistance) {
                minDistance = distance;
                result = port;
            }
        });
        return result;
    };

    /**
     * 端口显示时（悬停节点/选中节点）旧连线可能覆盖在小端口上，原生 mousedown 会落到
     * 连线上导致再次拉线失效；这里在捕获阶段拦截并转发到端口，保证端口优先响应。
     */
    const relayMouseDownToPort = (port: SVGElement, e: MouseEvent) => {
        relaying = true;
        try {
            const synthetic = new MouseEvent("mousedown", {
                bubbles: true,
                cancelable: true,
                view: window,
                button: e.button,
                buttons: e.buttons,
                clientX: e.clientX,
                clientY: e.clientY,
                screenX: e.screenX,
                screenY: e.screenY,
                ctrlKey: e.ctrlKey,
                metaKey: e.metaKey,
                shiftKey: e.shiftKey,
                altKey: e.altKey,
            });
            port.dispatchEvent(synthetic);
        } finally {
            relaying = false;
        }
    };

    // X6 的磁吸端口按下由 GraphView 的委托事件直接路由到 onMagnetMouseDown，
    // 不会派发 node:port:mousedown，因此这里监听容器原生 mousedown 判断端口按下。
    const container = graph.container;
    const handleContainerMouseDown = (e: MouseEvent) => {
        const target = e.target as Element | null;
        if (!target) return;
        // 选中边的端点箭头工具：拖动端点重连
        if (target.closest?.(ARROW_TOOL_SELECTOR)) {
            handlePortMouseDown();
            return;
        }
        const magnet = target.closest?.("[magnet]");
        if (magnet && container?.contains(magnet)) {
            handlePortMouseDown();
            return;
        }
        if (relaying) return;
        if (e.button !== 0) return;
        const port = getVisiblePortAtPoint(e.clientX, e.clientY);
        if (!port) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        relayMouseDownToPort(port, e);
    };

    // selection:changed 已覆盖单个/多个节点的全部选中变化，无需再监听 4 个细分事件
    graph.on("selection:changed", handleSelectionChange);
    graph.on("node:mouseenter", handleNodeMouseEnter);
    graph.on("node:mouseleave", handleNodeMouseLeave);
    graph.on("edge:mouseenter", handleEdgeMouseEnter);
    graph.on("edge:mouseleave", handleEdgeMouseLeave);
    graph.on("edge:dblclick", handleEdgeDblClick);
    graph.on("edge:removed", handleEdgeRemoved);
    container?.addEventListener("mousedown", handleContainerMouseDown, true);
    graph.on("edge:connected", handleEdgeConnected);

    return () => {
        removeMouseUpListener?.();
        removeMouseUpListener = null;
        if (rafId != null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
        connecting = false;
        graph.off("selection:changed", handleSelectionChange);
        graph.off("node:mouseenter", handleNodeMouseEnter);
        graph.off("node:mouseleave", handleNodeMouseLeave);
        graph.off("edge:mouseenter", handleEdgeMouseEnter);
        graph.off("edge:mouseleave", handleEdgeMouseLeave);
        graph.off("edge:dblclick", handleEdgeDblClick);
        graph.off("edge:removed", handleEdgeRemoved);
        container?.removeEventListener("mousedown", handleContainerMouseDown, true);
        graph.off("edge:connected", handleEdgeConnected);
    };
}
