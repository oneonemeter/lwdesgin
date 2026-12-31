import type { ReactNode } from "react";
import type { Graph, Node } from "@antv/x6";
import type { AttributeField } from "/@/components/attrs/core/types";
import { ensureComponentValues } from "/@/components/attrs/schema/values";
import { RuntimeComponentShell } from "./ComponentShell";
import type { ComponentRuntimeSpec } from "./types";

interface ShapePlugin {
  runtime?: ComponentRuntimeSpec;
  getResolvedFields(): AttributeField[];
  render(props: {
    node: Node;
    graph: Graph;
    values: LooseObject;
  }): ReactNode;
}

export interface RuntimeShapeHostProps {
  plugin: unknown;
  node: Node;
  graph: Graph;
}

/**
 * X6 React shape 与运行时外壳的桥接组件。
 * 每次渲染先补齐字段默认值，再把基础值交给运行时外壳计算绑定后的最终值。
 */
export function RuntimeShapeHost({ plugin: raw, node, graph }: RuntimeShapeHostProps) {
  const plugin = raw as ShapePlugin;
  if (!node.data) node.data = {};
  node.data.cellId = node.id;
  const fields = plugin.getResolvedFields();
  const values = ensureComponentValues(fields, node.data) as Record<
    string,
    unknown
  >;
  const baseValues = { ...values };
  return (
    <RuntimeComponentShell
      node={node}
      baseValues={baseValues}
      spec={plugin.runtime}
    >
      {(effective) =>
        plugin.render({
          node,
          graph,
          values: effective as LooseObject,
        })
      }
    </RuntimeComponentShell>
  );
}

export default RuntimeShapeHost;
