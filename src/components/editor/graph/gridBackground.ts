import type { Graph } from "@antv/x6";

interface GridArgsItem {
  color?: string;
  thickness?: number;
  factor?: number;
}

interface GridOptionsLike {
  size: number;
  visible: boolean;
  args?: GridArgsItem[] | GridArgsItem;
}

interface GridManagerLike {
  elem: HTMLDivElement;
  grid: GridOptionsLike;
  update: (options?: unknown) => void;
}

interface GraphEventTarget {
  on: (name: string, handler: (...args: unknown[]) => void, context?: unknown) => void;
  off: (name: string, handler: (...args: unknown[]) => void, context?: unknown) => void;
}

interface MatrixLike {
  a?: number;
  d?: number;
  e?: number;
  f?: number;
}

/**
 * 用纯 CSS 渐变绘制网格，替换 X6 默认的 SVG pattern 实现。
 *
 * X6 的 GridManager 在每次 scale / translate 时都会序列化整棵 SVG pattern、
 * 做 base64 编码后写入 background-image；改成 CSS 渐变后只需要更新
 * background-size / background-position，平移缩放时不再有 SVG 序列化开销。
 * 同时保留 X6 的 showGrid / hideGrid / setGridSize / drawGrid 等接口行为。
 */
export function applyCssGrid(graph: Graph): () => void {
  const manager = graph.grid as unknown as GridManagerLike;
  const originalUpdate = manager.update;
  const events = graph as unknown as GraphEventTarget;

  const draw = () => {
    const elem = manager.elem;
    if (!elem) return;

    const options = manager.grid;
    const size = options?.size || 0;
    if (!options?.visible || size <= 1) {
      elem.style.backgroundImage = "";
      elem.style.backgroundSize = "";
      elem.style.backgroundPosition = "";
      return;
    }

    const args = Array.isArray(options.args)
      ? options.args
      : options.args
        ? [options.args]
        : [];
    // 暗色皮肤下使用低对比度白色网格线，亮色保持页面配置的网格颜色
    const darkTheme =
      typeof document !== "undefined" &&
      document.documentElement.dataset.lwTheme === "dark";
    const minorColor = darkTheme
      ? "rgba(255, 255, 255, 0.06)"
      : args[0]?.color || "#d6d6d6";
    const majorColor = darkTheme
      ? "rgba(255, 255, 255, 0.1)"
      : args[1]?.color || "#c0c0c0";
    const factor = Math.max(2, args[1]?.factor || 4);
    const minorThickness = Math.max(1, args[0]?.thickness || 1);
    const majorThickness = Math.max(1, args[1]?.thickness || 1);

    const ctm = graph.matrix() as MatrixLike;
    const sx = ctm.a || 1;
    const sy = ctm.d || 1;
    const width = size * sx;
    const height = size * sy;
    const majorWidth = width * factor;
    const majorHeight = height * factor;
    const ox = ctm.e || 0;
    const oy = ctm.f || 0;

    elem.style.backgroundImage = [
      `linear-gradient(to right, ${majorColor} ${majorThickness}px, transparent ${majorThickness}px)`,
      `linear-gradient(to bottom, ${majorColor} ${majorThickness}px, transparent ${majorThickness}px)`,
      `linear-gradient(to right, ${minorColor} ${minorThickness}px, transparent ${minorThickness}px)`,
      `linear-gradient(to bottom, ${minorColor} ${minorThickness}px, transparent ${minorThickness}px)`,
    ].join(",");
    elem.style.backgroundSize = `${majorWidth}px ${majorHeight}px, ${majorWidth}px ${majorHeight}px, ${width}px ${height}px, ${width}px ${height}px`;
    const position = `${ox}px ${oy}px`;
    elem.style.backgroundPosition = [position, position, position, position].join(
      ","
    );
  };

  // GridManager 初始化时把原始 update 注册到了 scale/translate 事件上，
  // 需要先移除旧监听，再挂上 CSS 版本的绘制函数。
  events.off("scale", originalUpdate as never, manager);
  events.off("translate", originalUpdate as never, manager);
  manager.update = draw;
  events.on("scale", draw);
  events.on("translate", draw);
  draw();

  return () => {
    events.off("scale", draw);
    events.off("translate", draw);
    manager.update = originalUpdate;
    events.on("scale", originalUpdate as never, manager);
    events.on("translate", originalUpdate as never, manager);
  };
}
