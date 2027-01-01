import { Graph } from "@antv/x6";
import { NATIVE_SHADOW_FILTER, REACT_SHADOW_FILTER } from "./baseStyle";

type ShadowArgs = {
  dx?: number;
  dy?: number;
  blur?: number;
  color?: string;
  opacity?: number;
};

const SHADOW_REGION = 'x="-50%" y="-50%" width="200%" height="200%"';

const shadowArgs = (args: ShadowArgs = {}) => ({
  dx: typeof args.dx === "number" ? args.dx : 0,
  dy: typeof args.dy === "number" ? args.dy : 0,
  blur: typeof args.blur === "number" ? args.blur : 4,
  color: args.color || "black",
  opacity: typeof args.opacity === "number" ? args.opacity : 1,
});

let registered = false;

/**
 * 注册基础阴影滤镜（幂等）：
 * - lwDropShadow：原生图形用，输出阴影并合并源图形；
 * - lwShadow：React 组件用，只输出阴影——供 body 垫底矩形提供
 *   SourceAlpha，滤镜输出替换矩形本身，因此阴影画在 SVG 层，
 *   不会被 foreignObject 的 overflow: hidden 裁剪。
 * 两者都扩大 filter region（内置 dropShadow 默认只有 bbox 的 120%，
 * 大模糊时阴影边缘会被裁掉）。
 *
 * 本模块带副作用，仅在编辑器画布与 viewer 的入口处导入，
 * 不进入单测导入链（node 环境无法 value-import @antv/x6）。
 */
export function registerShadowFilters(): void {
  if (registered) return;
  registered = true;
  Graph.registerFilter(
    NATIVE_SHADOW_FILTER,
    (args: ShadowArgs = {}) => {
      const { dx, dy, blur, color, opacity } = shadowArgs(args);
      return `<filter ${SHADOW_REGION}>
        <feDropShadow stdDeviation="${blur}" dx="${dx}" dy="${dy}" flood-color="${color}" flood-opacity="${opacity}" />
      </filter>`;
    },
    true
  );
  Graph.registerFilter(
    REACT_SHADOW_FILTER,
    (args: ShadowArgs = {}) => {
      const { dx, dy, blur, color, opacity } = shadowArgs(args);
      return `<filter ${SHADOW_REGION}>
        <feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" />
        <feOffset dx="${dx}" dy="${dy}" result="offset" />
        <feFlood flood-color="${color}" flood-opacity="${opacity}" />
        <feComposite in2="offset" operator="in" />
      </filter>`;
    },
    true
  );
}
