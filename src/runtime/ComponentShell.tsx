import { useEffect, useReducer, type CSSProperties, type ReactNode } from "react";
import type { Node } from "@antv/x6";
import {
  getActiveRuntimeStore,
  subscribeActiveRuntimeStore,
} from "./activeStore";
import { normalizeNodeRuntime } from "./normalize";
import type { ComponentRuntimeSpec } from "./types";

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
 * - 应用公共字段 baseFill 作为背景色；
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

  const baseFill =
    typeof baseValues.baseFill === "string" ? baseValues.baseFill : "";
  const state = active && store
    ? store.resolveNodeState(node, baseValues, spec)
    : null;
  const backgroundColor =
    state?.fill ??
    (baseFill && baseFill !== "transparent" ? baseFill : undefined);
  const style: CSSProperties = {
    width: "100%",
    height: "100%",
    backgroundColor,
    visibility: state && !state.visible ? "hidden" : undefined,
    pointerEvents: state?.disabled ? "none" : undefined,
    opacity: state?.disabled ? 0.6 : undefined,
    color: state?.color,
  };

  return (
    <div
      style={style}
      data-lw-node={node?.id}
      data-lw-runtime={active ? "active" : undefined}
    >
      {children(state ? state.values : baseValues)}
    </div>
  );
}
