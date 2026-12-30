import type { Cell, Graph, Node } from "@antv/x6";

const PORT_BODY_SELECTOR = ".x6-port-body";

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
 * - 选中节点时自动显示其连接端口，取消选中时隐藏；
 * - 拖拽连线期间显示所有节点的连接端口；
 * - 连线落点在节点上但未压中端口时，自动吸附到最近端口。
 */
export function findNearestPort(
  node: Node,
  point: GraphPoint
): { id: string } | null {
  const ports = node.getPorts() as PortLike[];
  if (!ports?.length) return null;

  let nearest: { id: string } | null = null;
  let minDistance = Number.POSITIVE_INFINITY;

  ports.forEach((port) => {
    if (!port.id || !port.group) return;
    const center = getPortCenter(node, port.id, port.group);
    if (!center) return;
    const dx = center.x - point.x;
    const dy = center.y - point.y;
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
  let removeMouseUpListener: (() => void) | null = null;
  let rafId: number | null = null;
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

  const refresh = () => {
    rafId = null;
    const selectedIds = new Set(
      graph.getSelectedCells().map((cell) => cell.id)
    );
    graph.getNodes().forEach((node) => {
      const { elements, fresh } = resolvePortElements(node);
      if (!elements.length) return;
      applyVisibility(
        node,
        connecting || selectedIds.has(node.id),
        elements,
        fresh
      );
    });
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
    const { edge, type, currentCell, currentPort, currentPoint, e } = args;
    if (!edge || !currentCell || !currentCell.isNode()) return;
    // 已经命中端口则保持原样
    if (currentPort) return;

    let point: GraphPoint | null = currentPoint ?? null;
    if (e && typeof e.clientX === "number" && typeof e.clientY === "number") {
      point = graph.clientToLocal(e.clientX, e.clientY);
    }
    if (!point) return;

    const nearest = findNearestPort(currentCell, point);
    if (!nearest) return;

    const terminal = { cell: currentCell.id, port: nearest.id };
    if (type === "source") {
      edge.setSource(terminal);
    } else {
      edge.setTarget(terminal);
    }
  };

  // X6 的磁吸端口按下由 GraphView 的委托事件直接路由到 onMagnetMouseDown，
  // 不会派发 node:port:mousedown，因此这里监听容器原生 mousedown 判断端口按下。
  const container = graph.container;
  const handleContainerMouseDown = (e: MouseEvent) => {
    const target = e.target as Element | null;
    const magnet = target?.closest?.("[magnet]");
    if (!magnet || !container?.contains(magnet)) return;
    handlePortMouseDown();
  };

  // selection:changed 已覆盖单个/多个节点的全部选中变化，无需再监听 4 个细分事件
  graph.on("selection:changed", handleSelectionChange);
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
    container?.removeEventListener("mousedown", handleContainerMouseDown, true);
    graph.off("edge:connected", handleEdgeConnected);
  };
}
