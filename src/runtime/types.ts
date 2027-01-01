/**
 * 页面可操作运行时：类型定义。
 *
 * 运行时不依赖任何实时数据源。页面只引用「变量」，数据源适配器负责把值写入变量；
 * 商业版可以在外部注册 HTTP / WebSocket / MQTT 适配器，无需改动页面配置。
 */

export type RuntimeVariableType = "string" | "number" | "boolean" | "any";

export type RuntimeVariableScope = "page" | "global" | "session";

export interface RuntimeVariable {
  key: string;
  label?: string;
  type?: RuntimeVariableType;
  initial?: unknown;
  scope?: RuntimeVariableScope;
}

export type RuntimeBindingTarget =
  | "value"
  | "visible"
  | "disabled"
  | "fill"
  | "color"
  /** 动效属性：表达式为真时播放节点动画 */
  | "animation"
  /** 音乐开关：表达式为真时播放节点音频 */
  | "sound";

export interface RuntimeBinding {
  id: string;
  target: RuntimeBindingTarget;
  /** 受限表达式；双向绑定时必须是变量 key */
  expression: string;
  /** 仅 value 目标可用：oneWay 变量驱动组件，twoWay 同时写回变量 */
  mode?: "oneWay" | "twoWay";
  enabled?: boolean;
}

export type RuntimeEventType = "click" | "dblclick" | "change" | "load" | "leave";

export type RuntimeActionType =
  | "setVar"
  | "toggleVar"
  | "navigatePage"
  | "openUrl"
  | "message"
  | "resetVars"
  | "callSource";

export interface RuntimeAction {
  id?: string;
  type: RuntimeActionType;
  /** 条件表达式，为空或为真时执行 */
  condition?: string;
  /** 目标变量 / 数据源键 */
  target?: string;
  /** 值表达式 / 导航目标 / 数据源键 */
  value?: string;
  /** 目标页面（索引或页面标题） */
  page?: string | number;
  /** 打开地址 */
  url?: string;
  /** 提示文本 */
  text?: string;
  /** 数据源 id */
  sourceId?: string;
}

export interface RuntimeEvent {
  id: string;
  type: RuntimeEventType;
  condition?: string;
  actions: RuntimeAction[];
}

export interface RuntimeWatcher {
  id: string;
  /** 监听的变量 key */
  variable: string;
  condition?: string;
  actions: RuntimeAction[];
}

export interface RuntimeSourceMapping {
  /** 数据源内部的键 */
  sourceKey: string;
  /** 写入的变量 key */
  variable: string;
  /** 可选转换表达式，$value 为源值 */
  transform?: string;
}

export type SimulatePattern =
  | "constant"
  | "sine"
  | "ramp"
  | "random"
  | "step"
  | "toggle";

export interface RuntimeSourceConfig {
  id: string;
  type: "local" | "simulate" | (string & {});
  enabled?: boolean;
  config?: {
    intervalMs?: number;
    pattern?: SimulatePattern;
    min?: number;
    max?: number;
    period?: number;
    value?: number;
    [key: string]: unknown;
  };
  mappings?: RuntimeSourceMapping[];
}

export type RuntimeThemeName = "dark" | "light" | "industrial";

export type RuntimeFitMode = "contain" | "stretch";

/** 页面级运行时配置，保存在 page.runtime */
export interface PageRuntime {
  variables?: RuntimeVariable[];
  events?: RuntimeEvent[];
  watchers?: RuntimeWatcher[];
  sources?: RuntimeSourceConfig[];
  theme?: RuntimeThemeName;
  fit?: RuntimeFitMode;
}

export interface RuntimeCarouselConfig {
  enabled?: boolean;
  intervalMs?: number;
}

/** 节点级运行时配置，保存在 node.data.runtime */
export interface NodeRuntime {
  bindings?: RuntimeBinding[];
  events?: RuntimeEvent[];
}

/** 组件在运行时暴露的能力声明（由插件提供） */
export interface ComponentRuntimeSpec {
  /** 主值字段路径，例如 ["checked"] / ["data", "value"] */
  valuePath?: string[];
  /** 主值类型提示 */
  valueType?: RuntimeVariableType;
  /** 支持触发的事件类型 */
  events?: RuntimeEventType[];
}

export interface RuntimeValueMeta {
  at: number;
  quality?: "good" | "bad" | "stale";
  sourceId?: string;
}

export interface RuntimeVariableState {
  definition: RuntimeVariable;
  value: unknown;
  meta: RuntimeValueMeta;
}

export interface RuntimeSnapshot {
  version: number;
  variables: Record<string, RuntimeVariableState>;
}

export interface RuntimeLogEntry {
  id: number;
  time: number;
  tone: "info" | "warn" | "error";
  text: string;
}

export interface RuntimeNodeState {
  values: Record<string, unknown>;
  visible: boolean;
  disabled: boolean;
  fill?: string;
  color?: string;
}

/** 数据源适配器统一接口（商业版实现 HTTP / WS / MQTT 时实现该接口） */
export interface RuntimeDataSourceAdapter {
  readonly type: string;
  connect(store: RuntimeSourceHost, source: RuntimeSourceConfig): void;
  disconnect(): void;
  write?(
    store: RuntimeSourceHost,
    source: RuntimeSourceConfig,
    sourceKey: string,
    value: unknown
  ): void;
}

/** 适配器可调用的宿主能力 */
export interface RuntimeSourceHost {
  getVariable(key: string): unknown;
  setVariable(key: string, value: unknown, meta?: Partial<RuntimeValueMeta>): void;
  evaluate(expression: string, extraScope?: Record<string, unknown>): unknown;
  log(tone: RuntimeLogEntry["tone"], text: string): void;
}
