import type { Node } from "@antv/x6";
import { buildReactShadowFilterXml } from "/@/components/attrs/schema/baseStyle";

const SVG_NS = "http://www.w3.org/2000/svg";

/** 垫底矩形被覆盖前的原始 CSS fill（WeakMap 随 DOM 自动失效） */
const previousFill = new WeakMap<Element, string>();

/** 仅使用视图定位所需的最小结构（避免与 X6 的 Node 类型冲突） */
interface ShadowViewHost {
  model?: {
    graph?: {
      findViewByCell?: (cell: unknown) => { container?: Element | null } | null;
    };
  };
  findView?: (graph: unknown) => { container?: Element | null } | null;
}

function resolveContainer(node: Node): Element | null {
  const withModel = node as unknown as ShadowViewHost;
  const graph = withModel.model?.graph;
  try {
    const view = graph?.findViewByCell?.(node) ?? withModel.findView?.(graph);
    const container = view?.container;
    return container ?? null;
  } catch {
    return null;
  }
}

function shadowFilterId(nodeId: string): string {
  return `lw-node-shadow-${String(nodeId).replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

/**
 * 同步 React 组件（shape-*）的 SVG 层阴影。
 *
 * 不能通过 `cell.attr("body/filter")` 写入：React 组件形状注册为
 * effect: ["data","attrs"]，attrs 变化会让 x6-react-shape 整棵 React 树
 * 卸载重建（React 19 下重建可能失败，foreignObject 变空壳），
 * 因此直接改节点视图里的 SVG：primer 垫底矩形 + 节点内 <filter>。
 * 滤镜只输出阴影、不绘制矩形本身；矩形填充用内联样式（优先级高于
 * X6 写入的 fill 属性），仅供滤镜取 SourceAlpha。
 */
export function syncNodeShadowDom(node: Node, values: Record<string, unknown>): void {
  if (typeof document === "undefined") return;
  const container = resolveContainer(node);
  if (!container) return;
  const rect = container.querySelector("rect");
  if (!rect) return;

  const filterId = shadowFilterId(node.id);
  const existing = container.querySelector("filter[data-lw-shadow]");

  if (values.baseShadow !== true) {
    if (existing) existing.remove();
    if (rect.getAttribute("filter") === `url(#${filterId})`) {
      rect.removeAttribute("filter");
    }
    const prev = previousFill.get(rect);
    if (prev !== undefined) {
      if (prev) rect.style.fill = prev;
      else rect.style.removeProperty("fill");
      previousFill.delete(rect);
    }
    return;
  }

  if (!previousFill.has(rect)) {
    previousFill.set(rect, rect.style.fill || "");
  }
  rect.style.fill = "#000000";

  const temp = document.createElementNS(SVG_NS, "svg");
  temp.innerHTML = buildReactShadowFilterXml(filterId, values);
  const def = temp.firstElementChild;
  if (!def) return;
  def.setAttribute("data-lw-shadow", "1");
  if (existing) existing.remove();
  rect.parentElement?.insertBefore(def, rect);
  rect.setAttribute("filter", `url(#${filterId})`);
}
