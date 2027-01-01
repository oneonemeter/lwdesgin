import { useEffect, useReducer, type CSSProperties, type ReactNode } from "react";
import type { Node } from "@antv/x6";
import {
  getActiveRuntimeStore,
  subscribeActiveRuntimeStore,
} from "./activeStore";
import { normalizeNodeRuntime } from "./normalize";
import type { ComponentRuntimeSpec } from "./types";
import { resolveBaseStyle } from "/@/components/attrs/schema/baseStyle";
import { syncNodeShadowDom } from "./reactShadowDom";

export interface RuntimeComponentShellProps {
  node?: Node;
  baseValues: Record<string, unknown>;
  spec?: ComponentRuntimeSpec;
  children: (values: Record<string, unknown>) => ReactNode;
}

function nodeData(node: Node | undefined): LooseObject {
  if (!node) return {};
  if (typeof node.getData === "function") {
    try {
      return node.getData() ?? {};
    } catch {
      return {};
    }
  }
  return node.data ?? {};
}

/**
 * 所有 React 组件的统一运行时外壳：
 * - 应用基础样式字段：填充色、边框、圆角、阴影与整体不透明度；
 * - 运行时模式下按节点绑定计算最终 values / 显隐 / 禁用 / 填充色；
 * - 只对属于当前预览画布且配置了绑定的节点订阅变量变化。
 */
export function RuntimeComponentShell({
  node,
  baseValues,
  spec,
  children,
}: RuntimeComponentShellProps) {
  const store = getActiveRuntimeStore();
  const owned = Boolean(store && node && store.ownsNode(node));
  const runtime = owned ? normalizeNodeRuntime(nodeData(node).runtime) : null;
  const hasBindings = Boolean(
    runtime?.bindings?.some(
      (binding) => binding.enabled !== false && binding.expression?.trim()
    )
  );
  const active = Boolean(store && owned && hasBindings);
  const [, force] = useReducer((value: number) => value + 1, 0);

  // 预览开始时 store 晚于节点渲染创建，需要监听激活 store 变化重新连接
  useEffect(() => {
    const unsubscribe = subscribeActiveRuntimeStore(() => force());
    // 首次渲染与 effect 之间 store 可能已激活，挂载后重新读取一次
    force();
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!store || !active) return undefined;
    const unsubscribe = store.subscribe(() => force());
    return () => {
      unsubscribe();
    };
  }, [store, active]);

  // 阴影画在 SVG 层（body 垫底矩形 + <filter>），CSS box-shadow 会被
  // foreignObject 的 overflow: hidden 裁剪；直接写 DOM（不经 X6 attrs，
  // 避免 attrs 变化触发 react-shape 卸载重建 React 树）
  const shadowEnabled = baseValues.baseShadow === true;
  useEffect(() => {
    if (!node) return;
    syncNodeShadowDom(node, baseValues as LooseObject);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅阴影相关字段变化时同步
  }, [
    node,
    shadowEnabled,
    baseValues.baseShadowColor,
    baseValues.baseShadowBlur,
    baseValues.baseShadowX,
    baseValues.baseShadowY,
  ]);

  const state = active && store
    ? store.resolveNodeState(node, baseValues, spec)
    : null;
  const baseStyle = resolveBaseStyle(baseValues, {
    fill: typeof state?.fill === "string" ? state.fill : undefined,
  });
  const opacity = baseStyle.opacity * (state?.disabled ? 0.6 : 1);
  const hasBackdrop = Boolean(baseStyle.backdrop);
  const hasBorder = Boolean(baseStyle.border);
  const hasClip = baseStyle.radius > 0;
  const hasBaseShell = hasBackdrop || hasBorder || hasClip;

  const style: CSSProperties = {
    position: hasBaseShell ? "relative" : undefined,
    width: "100%",
    height: "100%",
    visibility: state && !state.visible ? "hidden" : undefined,
    pointerEvents: state?.disabled ? "none" : undefined,
    opacity: opacity < 1 ? opacity : undefined,
    color: state?.color,
  };

  const content = children(state ? state.values : baseValues);

  // 保持外壳 DOM 结构稳定（始终带内容包裹层），切换基础样式时不重建组件内容，
  // 避免图表、表格等内部状态被重置。
  return (
    <div
      style={style}
      data-lw-node={node?.id}
      data-lw-runtime={active ? "active" : undefined}
    >
      {hasBackdrop ? (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            boxSizing: "border-box",
            ...baseStyle.backdrop,
          }}
        />
      ) : null}
      <div
        style={{
          position: "relative",
          zIndex: hasBaseShell ? 1 : undefined,
          width: "100%",
          height: "100%",
          overflow: hasClip ? "hidden" : undefined,
          borderRadius: hasClip ? `${baseStyle.radius}px` : undefined,
        }}
      >
        {content}
      </div>
      {hasBorder ? (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            pointerEvents: "none",
            boxSizing: "border-box",
            ...baseStyle.border,
          }}
        />
      ) : null}
    </div>
  );
}
