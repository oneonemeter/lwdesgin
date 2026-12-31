import type {
  AttributeField,
  AttributeFieldType,
  AttributeOption,
  AttributeValues,
} from "../core/types";
import { AttributeType } from "../core/types";
import { translate } from "/@/utils/translate";

type Extra = Partial<
  Omit<AttributeField, "key" | "label" | "type" | "defaultValue">
>;

export type SelectOptionInput =
  | string
  | { value: string; label?: string; labelKey?: string };

const buildOptions = (values: SelectOptionInput[]): AttributeOption[] =>
  values.map((item) => {
    if (typeof item === "string") {
      return { label: translate(item), value: item };
    }
    return {
      label: item.labelKey
        ? translate(item.labelKey)
        : item.label ?? translate(item.value),
      value: item.value,
    };
  });

/** 文本字段工厂 */
export const text = (
  key: string,
  label: string,
  defaultValue: string,
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type: AttributeType.TextInput,
  defaultValue,
  ...extra,
});

/** 多行文本字段工厂 */
export const textArea = (
  key: string,
  label: string,
  defaultValue: string,
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type: AttributeType.TextArea,
  defaultValue,
  ...extra,
});

/** 数字字段工厂 */
export const number = (
  key: string,
  label: string,
  defaultValue: number,
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type: AttributeType.NumberInput,
  defaultValue,
  ...extra,
});

/** 颜色字段工厂 */
export const color = (
  key: string,
  label: string,
  defaultValue: string,
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type: AttributeType.ColorInput,
  defaultValue,
  ...extra,
});

/** 开关字段工厂 */
export const toggle = (
  key: string,
  label: string,
  defaultValue: boolean,
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type: AttributeType.Switch,
  defaultValue,
  ...extra,
});

/**
 * 下拉字段工厂。
 * options 是新设计的唯一选项来源，不再额外生成旧版 valueArr。
 */
export const select = (
  key: string,
  label: string,
  defaultValue: string,
  values: SelectOptionInput[],
  extra?: Extra
): AttributeField => {
  const options = buildOptions(values);
  return {
    key,
    label,
    type: AttributeType.Select,
    defaultValue,
    options,
    ...extra,
  };
};

/** 单选字段工厂 */
export const radio = (
  key: string,
  label: string,
  defaultValue: string,
  values: SelectOptionInput[],
  extra?: Extra
): AttributeField => {
  const options = buildOptions(values);
  return {
    key,
    label,
    type: AttributeType.Radio,
    defaultValue,
    options,
    ...extra,
  };
};

/**
 * 图表数据项/图例字段工厂。
 * defaultValue 是领域对象 { value, lengendList, saveDataArr }，不再是包装属性。
 */
export const legend = (
  key: string,
  label: string,
  defaultValue: unknown,
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type: AttributeType.Legend,
  defaultValue,
  ...extra,
});

/**
 * 自定义复合字段工厂。
 * 例如 arrTable、imgList、indicatorlight：面板通过 renderers 注入具体编辑器。
 */
export const custom = (
  key: string,
  label: string,
  type: AttributeFieldType,
  defaultValue: unknown,
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type,
  defaultValue,
  ...extra,
});

/** 字符串数组字段工厂，例如 X 轴分类值列表。 */
export const stringArray = (
  key: string,
  label: string,
  defaultValue: string[],
  extra?: Extra
): AttributeField => ({
  key,
  label,
  type: AttributeType.StringArray,
  defaultValue,
  ...extra,
});

/** 显式描述动态显示条件，便于阅读和复用 */
export const when = (
  predicate: (values: AttributeValues) => boolean
): AttributeField["visibleWhen"] => predicate;
