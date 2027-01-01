import type { Graph, Node, NodeMetadata } from "@antv/x6";
import { createElement, type ReactNode } from "react";
import type {
  AttributeField,
  AttributeValues,
} from "/@/components/attrs/core/types";
import {
  createComponentValues,
  ensureComponentValues,
} from "/@/components/attrs/schema/values";
import { defaultPorts } from "/@/plugins/ports";
import type { IPlugin, IPluginInfo, PluginContext } from "./types";
import { translate } from "/@/utils/translate";
import type { ComponentRuntimeSpec } from "/@/runtime/types";
import { baseStyleFields, isBaseStyleKey } from "/@/components/attrs/schema/baseStyle";
import { RuntimeShapeHost } from "/@/runtime/RuntimeShapeHost";


export interface ComponentRenderProps<
  TValues extends object = AttributeValues
> {
  /** 当前 X6 节点 */
  node: Node;
  /** 当前节点所在画布 */
  graph: Graph;
  /** 已补齐默认值的纯值映射；修改节点数据后会自动重新渲染 */
  values: TValues;
}

/**
 * 底层声明式组件基类。
 *
 * 普通组件作者优先继承 CommonComponentPlugin；本类只负责 React shape 的
 * 基础注册流程，不包含原生 X6 图形支持。
 *
 * 开发者只需要描述：
 * - id / name / icon
 * - 可选 fields（右侧属性面板会自动生成）
 * - render（组件内容）
 *
 * 其余工作由基类完成：
 * - 根据 icon 生成组件库缩略节点 displayMetaData
 * - 根据 fields 生成节点默认 values 和真实节点 realMetaData
 * - 注册 X6 React shape
 *
 * 如需定制缩略图布局或真实节点结构，可以覆写 buildDisplayMetaData /
 * buildRealMetaData 并调用 super，保留默认行为。
 */
export abstract class ComponentPlugin<
  TValues extends object = AttributeValues
> implements IPlugin {
  /** 组件标识，最终 shape 为 shape-{id}；如果 id 已以 shape- 开头则直接使用 */
  abstract id: string;
  /** 组件库和下方节点显示的名称 */
  abstract name: string;
  /** 组件库图标地址（即 displayMetaData.attrs.image.xlinkHref） */
  abstract icon: string;

  /** 组件库分组；完全由使用者自定义的字符串 */
  group = translate("plugin.defaultGroup");
  /** 组内排序，数值越小越靠前；不做偏移，0 就是 0，不支持负数 */
  order = 0;
  /** 分组排序，数值越小越靠前；内置分组占 10-100，第三方从 0 填写（实际 101 起） */
  groupOrder?: number;
  /** 是否注册；默认 true。false 时不会注册 shape，也不会进入组件库 */
  registered = true;
  /** 是否在组件库中显示；默认 true。registered 为 false 时该字段不生效 */
  visible = true;
  version = "1.0.0";
  author?: string;
  desc?: string;
  /** 拖入画布后的默认尺寸 */
  size = { width: 160, height: 80 };
  /** 组件库图标尺寸 */
  iconSize = 36;
  /** 属性面板字段 */
  fields: AttributeField[] = [];
  /** 运行时能力声明：主值字段路径、值类型与支持的事件 */
  runtime?: ComponentRuntimeSpec;
  /** 默认连接桩；传 null 可关闭 */
  ports: NodeMetadata["ports"] | null = defaultPorts;

  private _info?: IPluginInfo;
  private _realMetaData?: NodeMetadata;
  private _displayMetaData?: NodeMetadata;
  private _resolvedFields?: AttributeField[];

  /** registerReactShape 使用的 shape 名 */
  get shape(): string {
    return this.id.startsWith("shape-") ? this.id : `shape-${this.id}`;
  }

  get info(): IPluginInfo {
    if (!this._info) {
      this._info = {
        id: this.shape,
        name: this.name,
        group: this.group,
        version: this.version,
        author: this.author,
        desc: this.desc,
        icon: this.icon,
        order: this.order,
        groupOrder: this.groupOrder,
      };
    }
    return this._info;
  }

  /**
   * 字段解析入口。默认使用 fields；
   * 需要从外部配置来源取字段的组件可以覆写它。
   */
  protected resolveFields(): AttributeField[] {
    return this.fields;
  }

  /**
   * 最终交给属性面板与默认值生成的字段列表。
   * 所有组件统一注入基础样式字段（填充、边框、圆角、不透明度、阴影），
   * 默认值不改变旧页面外观；组件自定义的同名字段会被基础样式覆盖。
   */
  getResolvedFields(): AttributeField[] {
    if (!this._resolvedFields) {
      const own = this.resolveFields() ?? [];
      const base = baseStyleFields();
      this._resolvedFields = [
        ...base,
        ...own.filter((field) => !isBaseStyleKey(field.key)),
      ];
    }
    return this._resolvedFields;
  }

  get realMetaData(): NodeMetadata {
    if (!this._realMetaData) {
      this._realMetaData = this.buildRealMetaData();
    }
    return this._realMetaData;
  }

  set realMetaData(meta: NodeMetadata) {
    this._realMetaData = meta;
  }

  get displayMetaData(): NodeMetadata {
    if (!this._displayMetaData) {
      this._displayMetaData = this.buildDisplayMetaData(this.realMetaData);
    }
    return this._displayMetaData;
  }

  set displayMetaData(meta: NodeMetadata) {
    this._displayMetaData = meta;
  }

  /**
   * 默认真实节点元数据。开发者可以覆写后调用 super 做局部定制。
   */
  protected buildRealMetaData(): NodeMetadata {
    return {
      shape: this.shape,
      width: this.size.width,
      height: this.size.height,
      ...(this.ports ? { ports: this.ports } : {}),
      data: {
        cellId: "",
        values: createComponentValues(this.getResolvedFields()),
      },
    };
  }

  /**
   * 默认组件库缩略节点。只要提供 icon，xlinkHref 和其余展示元数据由基类生成。
   */
  protected buildDisplayMetaData(realMetaData: NodeMetadata): NodeMetadata {
    return {
      shape: "image",
      width: this.iconSize,
      height: this.iconSize,
      attrs: {
        image: {
          xlinkHref: this.icon,
        },
      },
      data: {
        name: this.name,
        realMetaData,
      },
    };
  }

  /**
   * 幂等注册 X6 React shape。
   * 通常由 PluginManager 调用，开发者不需要手动调用。
   */
  register(ctx: PluginContext): void {
    if (!this.registered) return;
    ctx.registerReactShape({
      shape: this.shape,
      // 位置/尺寸/角度变化由画布 SVG 通过 transform 处理，不需要重建 React 子树；
      // 只有内容数据与样式属性变化时才触发组件重新渲染，拖动节点不再重渲染 React。
      effect: ["data", "attrs"],
      // primer: 提供 body 垫底矩形，基础阴影通过 SVG 滤镜画在该矩形上
      //（CSS box-shadow 会被 foreignObject 的 overflow: hidden 裁剪）
      primer: "rect",
      attrs: {
        body: {
          fill: "none",
          stroke: "none",
          refWidth: "100%",
          refHeight: "100%",
        },
      },
      component: ({ node, graph }) =>
        createElement(RuntimeShapeHost, { plugin: this, node, graph }),
    });
  }

  /** 组件内容渲染；values 已由 fields 的默认值补齐 */
  abstract render(props: ComponentRenderProps<TValues>): ReactNode;
}
