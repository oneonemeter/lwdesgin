import type { Cell, Graph } from "@antv/x6";

const MOVE_THRESHOLD = 1;

/**
 * 多选后点击其中一个选中组件（未拖动）时，把选择收敛为该组件，
 * 与 draw.io / 常见设计器的交互保持一致；框选拖拽本身不受影响。
 */
export function setupSelectionBehavior(graph: Graph): () => void {
  let down: { cell: Cell; x: number; y: number } | null = null;
  let moved = false;
  let pendingTimer: number | null = null;

  const reset = () => {
    down = null;
    moved = false;
  };

  const onBoxMouseDown = (args: LooseObject) => {
    const { cell, x, y } = args;
    if (
      !cell ||
      typeof x !== "number" ||
      typeof y !== "number" ||
      graph.getSelectedCellCount() <= 1
    ) {
      reset();
      return;
    }
    down = { cell, x, y };
    moved = false;
  };

  const onBoxMouseMove = (args: LooseObject) => {
    if (!down) return;
    const { x, y } = args;
    if (typeof x !== "number" || typeof y !== "number") return;
    if (
      Math.abs(x - down.x) > MOVE_THRESHOLD ||
      Math.abs(y - down.y) > MOVE_THRESHOLD
    ) {
      moved = true;
    }
  };

  const onBoxMouseUp = (args: LooseObject) => {
    const clicked = down && !moved ? down.cell : null;
    const e = args?.e as MouseEvent | undefined;
    reset();
    // 按住修饰键时不收敛，保留原有选择
    if (
      !clicked ||
      (e && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) ||
      graph.getSelectedCellCount() <= 1
    ) {
      return;
    }
    const cellId = clicked.id;
    if (pendingTimer != null) {
      window.clearTimeout(pendingTimer);
    }
    pendingTimer = window.setTimeout(() => {
      pendingTimer = null;
      const cell = graph.getCellById(cellId);
      if (!cell || graph.getSelectedCellCount() <= 1) return;
      graph.cleanSelection();
      graph.select(cell);
    }, 0);
  };

  graph.on("box:mousedown", onBoxMouseDown);
  graph.on("box:mousemove", onBoxMouseMove);
  graph.on("box:mouseup", onBoxMouseUp);

  return () => {
    if (pendingTimer != null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    reset();
    graph.off("box:mousedown", onBoxMouseDown);
    graph.off("box:mousemove", onBoxMouseMove);
    graph.off("box:mouseup", onBoxMouseUp);
  };
}
