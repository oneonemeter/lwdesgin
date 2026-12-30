import type { NodeMetadata } from "@antv/x6";
import type { Cell, Graph, Node } from "@antv/x6";
import type { register } from "@antv/x6-react-shape";
import type { AttributeField } from "/@/components/attrs/core/types";

/**
 * 插件元信息：组件库分组、展示名称与版本。
 */
export interface IPluginInfo {
  /** 唯一标识，建议与 X6 shape 名一致 */
  id?: string;
  name: string;
  group: string;
  version?: string;
  author?: string;
  desc?: string;
  icon?: string;
  /**
   * 组件在分组内的排序，数值越小越靠前。
   * 不做偏移、不做上限限制，0 就是 0；不支持负数（负数按 0 处理）。
   */
  order?: number;
  /**
   * 分组排序，数值越小越靠前。
   * 内置分组占 10-100；第三方从 0 填写，实际排序值 = 101 + groupOrder
   * （即 groupOrder=0 时实际为 101，排在内置分组之后）。不支持负数。
   */
  groupOrder?: number;
}

/**
 * 分组声明：集中控制分组标题与排序，优先级高于组件上的 groupOrder。
 */
export interface PluginGroupOptions {
  /** 分组名称，与插件的 info.group 保持一致 */
  name: string;
  /** 分组显示标题，不填时使用分组名称 */
  title?: string;
  /** 分组排序，数值越小越靠前 */
  order?: number;
}

/**
 * 插件注册选项。
 */
export interface PluginRegisterOptions {
  /**
   * 标记为内置组件：
   * - 分组排序按内置区间 10-100（组内 order 不区分内置/第三方）；
   * - 可通过 setHideBuiltin(true) 从组件栏隐藏（shape 仍保留注册）。
   */
  builtin?: boolean;
}

/**
 * 插件注册时由管理器注入的上下文。
 */
export interface PluginContext {
  Graph: typeof Graph;
  registerReactShape: typeof register;
  defaultPorts: object;
}

/**
 * 组态图元插件契约。内置与外部 JS 插件都必须实现该接口。
 */
export interface IPlugin {
  info: IPluginInfo;
  /**
   * 是否注册该组件；不填写默认 true。
   * false 时 PluginManager 不注册 shape，也不把插件写入注册表。
   */
  registered?: boolean;
  /**
   * 是否在组件库中显示；不填写默认 true。
   * 仅当 registered 不为 false 时生效；false 时节点仍可正常渲染已有画布。
   */
  visible?: boolean;
  /** 组件库缩略节点 */
  displayMetaData?: NodeMetadata;
  /** 拖入画布后的真实节点 */
  realMetaData: NodeMetadata;
  /** 幂等注册 X6 shape */
  register(ctx: PluginContext): void;
  /**
   * 右侧属性面板字段。
   *
   * 插件声明 fields 后，PluginManager.getAttributeFieldsByShape 会自动发现，
   * 不需要修改设计器代码。
   */
  fields?: AttributeField[];
}

export type PluginCtor = new () => IPlugin;

/**
 * 外部插件扫描/加载选项。
 */
export interface PluginScanOptions {
  /** 运行时基路径，例如 /ext-plugins */
  baseUrl?: string;
  /** 清单文件名，默认 manifest.json */
  manifestFile?: string;
  /** 不走清单、直接加载的 URL 列表 */
  urls?: string[];
  /** 宿主 Vite glob 得到的模块表 */
  modules?: Record<string, unknown>;
}

export interface PluginManifestEntry {
  id: string;
  file: string;
  name?: string;
  group?: string;
  /** 覆盖插件声明的组内排序 */
  order?: number;
  /** 覆盖插件声明的分组排序 */
  groupOrder?: number;
}

export interface PluginManifest {
  /** 全局分组顺序（按分组名排列），优先级最高 */
  groupOrder?: string[];
  plugins: PluginManifestEntry[];
}
