import type { ReactNode } from "react";

/**
 * 属性字段的已知编辑器类型。
 *
 * 内置控件和内置复合编辑器集中在这里，开发者可以用枚举获得补全和引用跳转。
 * 仍允许通过 `AttributeFieldType` 的字符串分支扩展自定义编辑器。
 */
export enum AttributeType {
  TextInput = "textInput",
  TextArea = "textArea",
  NumberInput = "numberInput",
  Switch = "switch",
  ColorInput = "colorInput",
  ItemColors = "itemColors",
  Select = "select",
  Radio = "radio",
  Legend = "lengend",
  ArrTable = "arrTable",
  Image = "img",
  ImageList = "imgList",
  IndicatorLight = "indicatorlight",
  StringArray = "stringArray",
  SceneModels = "sceneModels",
}

/**
 * 基础属性控件类型。
 * 保留这个类型名，便于只接收基础文本/数字/开关等控件的场景。
 */
export type BaseAttributeType =
  | AttributeType.TextInput
  | AttributeType.NumberInput
  | AttributeType.Switch
  | AttributeType.ColorInput
  | AttributeType.Select
  | AttributeType.Radio;

/**
 * 属性字段可以是已知编辑器，也可以是项目扩展的复合控件类型。
 * 使用 `(string & {})` 保留自定义类型的 IDE 提示，避免把属性系统写死。
 */
export type AttributeFieldType = AttributeType | (string & {});

export interface AttributeOption<
  TValue extends string | number | boolean = string | number | boolean
> {
  label: string;
  value: TValue;
  disabled?: boolean;
}

/**
 * 一个属性字段的完整定义。
 *
 * 字段定义只描述“如何编辑”，不关心数据存在 X6、ECharts 还是普通 React state。
 * 这样基础属性组件可以独立给外部调用，图表、X6 只需在其上做适配层。
 */
export interface AttributeField<TValue = unknown> {
  /** 数据字段名，例如 title、titleColor、xAxisShow */
  key: string;
  /** 属性面板中显示的标签 */
  label: string;
  /** 使用哪个编辑器 */
  type: AttributeFieldType;
  /** 新建数据时的默认值 */
  defaultValue?: TValue;
  /** select / radio 可选项 */
  options?: AttributeOption[];
  /** number 的最小值、最大值、步长、精度 */
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  /** 文本相关属性 */
  placeholder?: string;
  maxLength?: number;
  /** 编辑限制 */
  readOnly?: boolean;
  disabled?: boolean;
  /** 分组和排序，AttributePanel 使用；顺序相同则保持字段声明顺序 */
  group?: string;
  order?: number;
  /** 鼠标悬停提示，用于解释复杂属性的含义 */
  description?: string;
  /**
   * 自定义编辑器需要的额外 UI 配置（例如图片列表的 listType / maxCount）。
   * 该配置只属于字段声明，不会写入 node.data.values。
   */
  props?: Record<string, unknown>;
  /**
   * 动态显示条件：返回 false 时字段不显示。
   * 参数是当前面板的纯值映射。
   */
  visibleWhen?: (values: AttributeValues) => boolean;
  /** 自定义渲染器 key；未指定时按 type 查找 renderers，再回退到基础控件 */
  renderer?: string;
}

/** 属性面板使用的纯值映射 */
export type AttributeValues = Record<string, unknown>;

export interface AttributeRendererProps {
  field: AttributeField;
  value: unknown;
  values: AttributeValues;
  onChange: (value: unknown) => void;
}

/**
 * 复合属性的自定义渲染器。例如图例编辑器、表格编辑器。
 * 基础控件已经内置，不需要注册。
 */
export type AttributeFieldRenderer = (props: AttributeRendererProps) => ReactNode;

export interface AttributePanelProps {
  fields: AttributeField[];
  values: AttributeValues;
  /** 更新一个字段后的回写回调。third arg 是更新后的完整 values（纯值） */
  onChange: (
    key: string,
    value: unknown,
    nextValues: AttributeValues
  ) => void;
  /** 复合类型渲染器；key 可以是 field.type 或 field.renderer */
  renderers?: Record<string, AttributeFieldRenderer>;
  className?: string;
  /** 没有可见字段时显示的内容 */
  emptyText?: ReactNode;
}
