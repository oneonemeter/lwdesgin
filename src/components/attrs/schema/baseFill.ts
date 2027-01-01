/**
 * 兼容旧引用：基础填充色字段的实现已迁移到 baseStyle.ts。
 */
export {
  BASE_FILL_KEY,
  baseFillField,
  baseStyleFields,
  BASE_STYLE_KEYS,
  BASE_STYLE_DEFAULTS,
  isBaseStyleKey,
  isVisibleBaseColor,
  resolveBaseStyle,
  applyNativeBaseStyle,
} from "./baseStyle";
export type {
  BaseStyleFieldOptions,
  ResolveBaseStyleOptions,
  ResolvedBaseStyle,
  ApplyNativeBaseStyleOptions,
} from "./baseStyle";
