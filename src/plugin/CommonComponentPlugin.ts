import type { NodeMetadata } from "@antv/x6";
import type { ReactNode } from "react";
import type { AttributeValues } from "/@/components/attrs/core/types";
import { ComponentPlugin } from "./ComponentPlugin";
import type { ComponentRenderProps } from "./ComponentPlugin";
import type { PluginContext } from "./types";

const createDefaultNodeAttrs = (): LooseObject => ({
  body: {
    fill: "transparent",
    strokeWidth: 2,
  },
  text: {
    textWrap: {
      text: "",
    },
  },
});

/**
 * 面向组件作者的统一基类。
 *
 * - React 组件：提供 render + fields，继承自 CommonComponentPlugin 即可；
 * - X6 原生图形：设置 nodeShape（以及可选的 nodeAttrs/nodeData/points）后，
 *   基类会自动跳过 React shape 注册并使用原生 shape；
 * - 注册、显示、图标缩略元数据、默认值、属性面板和连接桩都沿用统一流程。
 */
export abstract class CommonComponentPlugin<
  TValues extends object = AttributeValues
> extends ComponentPlugin<TValues> {
  /** 默认不显示连接桩；需要时设置为 defaultPorts 或自定义端口 */
  ports = null;
  /** 设置后使用 X6 原生 shape，不再注册 React shape */
  nodeShape?: string;
  /** 原生 X6 shape 的 data 元数据 */
  nodeData: LooseObject = { editable: true };
  /** 节点 attrs；原生 shape 未设置时使用基础图形默认样式 */
  nodeAttrs?: LooseObject;
  /** 原生 polygon 的 points */
  points?: string | Array<{ x: number; y: number }>;

  protected buildRealMetaData(): NodeMetadata {
    if (this.nodeShape) {
      return {
        shape: this.nodeShape,
        width: this.size.width,
        height: this.size.height,
        ...(this.points !== undefined ? { points: this.points } : {}),
        attrs: this.nodeAttrs ?? createDefaultNodeAttrs(),
        data: this.nodeData,
        ...(this.ports ? { ports: this.ports } : {}),
      } as NodeMetadata;
    }

    const meta = super.buildRealMetaData();
    return this.nodeAttrs ? { ...meta, attrs: this.nodeAttrs } : meta;
  }

  register(ctx: PluginContext): void {
    if (this.nodeShape) return;
    super.register(ctx);
  }

  /** React 组件覆写此方法；原生 X6 图形不需要覆写。 */
  render(_props: ComponentRenderProps<TValues>): ReactNode {
    return null;
  }
}
