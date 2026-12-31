import { translate } from "/@/utils/translate";
import type { AttributeField } from "../core/types";
import { color } from "./factories";

export const BASE_FILL_KEY = "baseFill";

/**
 * 所有组件共用的「基础填充色」字段。
 * 默认 transparent，旧页面样式保持不变；组件显式填充/运行时绑定优先。
 */
export function baseFillField(): AttributeField {
  return color(BASE_FILL_KEY, translate("attr.baseFill"), "transparent", {
    group: translate("attr.group.basicStyle"),
    order: -100,
    description: translate("attr.baseFillDesc"),
  });
}
