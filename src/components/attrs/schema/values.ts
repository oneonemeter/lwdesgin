import { cloneDeep } from "lodash";
import type { AttributeField } from "../core/types";

export type ComponentValues = Record<string, unknown>;

/**
 * 根据字段声明生成一组纯值。
 * 每个字段的 defaultValue 直接写入 values，不再存在 attrType/labelName 包装。
 */
export function createComponentValues(
  fields: AttributeField[]
): ComponentValues {
  const values: ComponentValues = {};
  fields.forEach((field) => {
    values[field.key] = cloneDeep(field.defaultValue);
  });
  return values;
}

/**
 * 组件渲染前补齐缺失字段。值直接存放在 nodeData.values[key]。
 */
export function ensureComponentValues(
  fields: AttributeField[],
  nodeData: { values?: ComponentValues }
): ComponentValues {
  if (!nodeData.values) {
    nodeData.values = {};
  }
  const values = nodeData.values;
  fields.forEach((field) => {
    if (values[field.key] === undefined) {
      values[field.key] = cloneDeep(field.defaultValue);
    }
  });
  return values;
}
