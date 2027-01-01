import type { CSSProperties } from "react";
import type { Cell } from "@antv/x6";
import tinycolor from "tinycolor2";
import { translate } from "/@/utils/translate";
import type { AttributeField, AttributeValues } from "../core/types";
import { color, number, select, toggle, when } from "./factories";

export const BASE_FILL_KEY = "baseFill";
export const BASE_STROKE_KEY = "baseStroke";
export const BASE_STROKE_WIDTH_KEY = "baseStrokeWidth";
export const BASE_STROKE_STYLE_KEY = "baseStrokeStyle";
export const BASE_RADIUS_KEY = "baseRadius";
export const BASE_OPACITY_KEY = "baseOpacity";
export const BASE_SHADOW_KEY = "baseShadow";
export const BASE_SHADOW_COLOR_KEY = "baseShadowColor";
export const BASE_SHADOW_BLUR_KEY = "baseShadowBlur";
export const BASE_SHADOW_X_KEY = "baseShadowX";
export const BASE_SHADOW_Y_KEY = "baseShadowY";

/** 所有组件共用的基础样式字段键，按面板显示顺序排列。 */
export const BASE_STYLE_KEYS: readonly string[] = [
  BASE_FILL_KEY,
  BASE_STROKE_KEY,
  BASE_STROKE_WIDTH_KEY,
  BASE_STROKE_STYLE_KEY,
  BASE_RADIUS_KEY,
  BASE_OPACITY_KEY,
  BASE_SHADOW_KEY,
  BASE_SHADOW_COLOR_KEY,
  BASE_SHADOW_BLUR_KEY,
  BASE_SHADOW_X_KEY,
  BASE_SHADOW_Y_KEY,
];

export const BASE_STYLE_DEFAULTS = {
  baseFill: "transparent",
  baseStroke: "transparent",
  baseStrokeWidth: 1,
  baseStrokeStyle: "solid",
  baseRadius: 0,
  baseOpacity: 100,
  baseShadow: false,
  baseShadowColor: "#00000059",
  baseShadowBlur: 12,
  baseShadowX: 0,
  baseShadowY: 4,
} as const;

export const BASE_STROKE_WIDTH_RANGE = { min: 0, max: 20 } as const;
export const BASE_RADIUS_RANGE = { min: 0, max: 200 } as const;
export const BASE_SHADOW_BLUR_RANGE = { min: 0, max: 100 } as const;
export const BASE_SHADOW_OFFSET_RANGE = { min: -100, max: 100 } as const;

const GROUP = () => translate("attr.group.basicStyle");

/** 判断字段键是否属于基础样式字段。 */
export function isBaseStyleKey(key: string): boolean {
  return BASE_STYLE_KEYS.includes(key);
}

export interface BaseStyleFieldOptions {
  /** 是否追加圆角字段；原生非矩形图形无法设置圆角，可关闭。默认 true。 */
  includeRadius?: boolean;
}

/**
 * 所有组件共用的「基础填充色」字段（兼容旧导出）。
 * 默认 transparent，旧页面样式保持不变；运行时绑定与组件自身背景优先。
 */
export function baseFillField(): AttributeField {
  return color(BASE_FILL_KEY, translate("attr.baseFill"), BASE_STYLE_DEFAULTS.baseFill, {
    group: GROUP(),
    order: -100,
    description: translate("attr.baseFillDesc"),
  });
}

function hasStrokeConfigured(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.trim() !== "" &&
    value.trim().toLowerCase() !== "transparent"
  );
}

/**
 * 所有组件共用的基础样式字段：
 * 填充色、边框（颜色/宽度/线型）、圆角、不透明度与阴影。
 * 全部默认值都不改变组件原有外观。
 */
export function baseStyleFields(options: BaseStyleFieldOptions = {}): AttributeField[] {
  const group = GROUP();
  const strokeVisible = when((values) => hasStrokeConfigured(values.baseStroke));
  const shadowVisible = when((values) => values.baseShadow === true);
  const fields: AttributeField[] = [
    baseFillField(),
    color(BASE_STROKE_KEY, translate("attr.baseStroke"), BASE_STYLE_DEFAULTS.baseStroke, {
      group,
      order: -99,
      description: translate("attr.baseStrokeDesc"),
    }),
    number(
      BASE_STROKE_WIDTH_KEY,
      translate("attr.baseStrokeWidth"),
      BASE_STYLE_DEFAULTS.baseStrokeWidth,
      {
        group,
        order: -98,
        min: BASE_STROKE_WIDTH_RANGE.min,
        max: BASE_STROKE_WIDTH_RANGE.max,
        description: translate("attr.baseStrokeWidthDesc"),
        visibleWhen: strokeVisible,
      }
    ),
    select(
      BASE_STROKE_STYLE_KEY,
      translate("attr.baseStrokeStyle"),
      BASE_STYLE_DEFAULTS.baseStrokeStyle,
      [
        { value: "solid", labelKey: "attr.baseStrokeStyle.solid" },
        { value: "dashed", labelKey: "attr.baseStrokeStyle.dashed" },
        { value: "dotted", labelKey: "attr.baseStrokeStyle.dotted" },
      ],
      {
        group,
        order: -97,
        description: translate("attr.baseStrokeStyleDesc"),
        visibleWhen: strokeVisible,
      }
    ),
  ];
  if (options.includeRadius !== false) {
    fields.push(
      number(
        BASE_RADIUS_KEY,
        translate("attr.baseRadius"),
        BASE_STYLE_DEFAULTS.baseRadius,
        {
          group,
          order: -96,
          min: BASE_RADIUS_RANGE.min,
          max: BASE_RADIUS_RANGE.max,
          description: translate("attr.baseRadiusDesc"),
        }
      )
    );
  }
  fields.push(
    number(
      BASE_OPACITY_KEY,
      translate("attr.baseOpacity"),
      BASE_STYLE_DEFAULTS.baseOpacity,
      {
        group,
        order: -95,
        min: 0,
        max: 100,
        step: 1,
        description: translate("attr.baseOpacityDesc"),
      }
    ),
    toggle(BASE_SHADOW_KEY, translate("attr.baseShadow"), BASE_STYLE_DEFAULTS.baseShadow, {
      group,
      order: -94,
      description: translate("attr.baseShadowDesc"),
    }),
    color(
      BASE_SHADOW_COLOR_KEY,
      translate("attr.baseShadowColor"),
      BASE_STYLE_DEFAULTS.baseShadowColor,
      {
        group,
        order: -93,
        visibleWhen: shadowVisible,
      }
    ),
    number(
      BASE_SHADOW_BLUR_KEY,
      translate("attr.baseShadowBlur"),
      BASE_STYLE_DEFAULTS.baseShadowBlur,
      {
        group,
        order: -92,
        min: BASE_SHADOW_BLUR_RANGE.min,
        max: BASE_SHADOW_BLUR_RANGE.max,
        visibleWhen: shadowVisible,
      }
    ),
    number(BASE_SHADOW_X_KEY, translate("attr.baseShadowX"), BASE_STYLE_DEFAULTS.baseShadowX, {
      group,
      order: -91,
      min: BASE_SHADOW_OFFSET_RANGE.min,
      max: BASE_SHADOW_OFFSET_RANGE.max,
      visibleWhen: shadowVisible,
    }),
    number(BASE_SHADOW_Y_KEY, translate("attr.baseShadowY"), BASE_STYLE_DEFAULTS.baseShadowY, {
      group,
      order: -90,
      min: BASE_SHADOW_OFFSET_RANGE.min,
      max: BASE_SHADOW_OFFSET_RANGE.max,
      visibleWhen: shadowVisible,
    })
  );
  return fields;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function finiteNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseColor(value: unknown): tinycolor.Instance | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "transparent") return null;
  const parsed = tinycolor(trimmed);
  return parsed.isValid() ? parsed : null;
}

/** 颜色是否存在且 alpha 大于 0。 */
export function isVisibleBaseColor(value: unknown): boolean {
  const parsed = parseColor(value);
  return Boolean(parsed && parsed.getAlpha() > 0);
}

function cssBorderStyle(value: unknown): "solid" | "dashed" | "dotted" {
  if (value === "dashed") return "dashed";
  if (value === "dotted") return "dotted";
  return "solid";
}

/** 原生图形虚线映射：实线无 dasharray，虚线 6/4，点线 1/4。 */
export function baseStrokeDasharray(value: unknown): number[] | undefined {
  if (value === "dashed") return [6, 4];
  if (value === "dotted") return [1, 4];
  return undefined;
}

export interface ResolveBaseStyleOptions {
  /** 运行时绑定提供的填充色，优先级高于 baseFill。传入空字符串或 transparent 视为清除。 */
  fill?: string;
}

export interface ResolvedBaseStyle {
  /** 背景与阴影层（位于组件内容下方）；无可见内容时为 null */
  backdrop: CSSProperties | null;
  /** 边框层（覆盖在组件内容上方，不响应事件）；无可见边框时为 null */
  border: CSSProperties | null;
  /** 外框圆角半径（px），大于 0 时需要裁剪内容圆角 */
  radius: number;
  /** 整体不透明度 0~1 */
  opacity: number;
}

/**
 * 把基础样式字段值解析为外壳表面层样式。
 * React 组件外壳用 CSS 渲染填充/边框/圆角；阴影画在 SVG 滤镜层
 * （applyReactBaseShadow），因为 foreignObject 的 overflow: hidden
 * 会裁剪组件边界外的 box-shadow。
 */
export function resolveBaseStyle(
  values: AttributeValues,
  options: ResolveBaseStyleOptions = {}
): ResolvedBaseStyle {
  const fillSource = options.fill !== undefined ? options.fill : values.baseFill;
  const backgroundColor = isVisibleBaseColor(fillSource)
    ? String(fillSource).trim()
    : undefined;

  const strokeVisible = isVisibleBaseColor(values.baseStroke);
  const strokeWidth = clamp(
    finiteNumber(values.baseStrokeWidth, BASE_STYLE_DEFAULTS.baseStrokeWidth),
    BASE_STROKE_WIDTH_RANGE.min,
    BASE_STROKE_WIDTH_RANGE.max
  );
  const borderCss =
    strokeVisible && strokeWidth > 0
      ? `${strokeWidth}px ${cssBorderStyle(values.baseStrokeStyle)} ${String(
          values.baseStroke
        ).trim()}`
      : undefined;

  const radius = clamp(
    finiteNumber(values.baseRadius, BASE_STYLE_DEFAULTS.baseRadius),
    BASE_RADIUS_RANGE.min,
    BASE_RADIUS_RANGE.max
  );
  const opacity =
    clamp(finiteNumber(values.baseOpacity, BASE_STYLE_DEFAULTS.baseOpacity), 0, 100) / 100;

  const backdrop: CSSProperties = {};
  if (backgroundColor) backdrop.backgroundColor = backgroundColor;
  const hasBackdrop = Object.keys(backdrop).length > 0;
  if (hasBackdrop && radius > 0) {
    backdrop.borderRadius = `${radius}px`;
  }

  const border: CSSProperties | null = borderCss ? { border: borderCss } : null;
  if (border && radius > 0) {
    border.borderRadius = `${radius}px`;
  }

  return {
    backdrop: hasBackdrop ? backdrop : null,
    border,
    radius,
    opacity,
  };
}

/** 原生 X6 图形的圆角只支持矩形。 */
const NATIVE_RADIUS_SHAPE = "rect";

function nativeShadowFilter(values: AttributeValues) {
  const color =
    parseColor(values.baseShadowColor) ?? tinycolor(BASE_STYLE_DEFAULTS.baseShadowColor);
  const rgb = color.toRgb();
  return {
    name: NATIVE_SHADOW_FILTER,
    args: {
      dx: clamp(
        finiteNumber(values.baseShadowX, BASE_STYLE_DEFAULTS.baseShadowX),
        BASE_SHADOW_OFFSET_RANGE.min,
        BASE_SHADOW_OFFSET_RANGE.max
      ),
      dy: clamp(
        finiteNumber(values.baseShadowY, BASE_STYLE_DEFAULTS.baseShadowY),
        BASE_SHADOW_OFFSET_RANGE.min,
        BASE_SHADOW_OFFSET_RANGE.max
      ),
      blur:
        clamp(
          finiteNumber(values.baseShadowBlur, BASE_STYLE_DEFAULTS.baseShadowBlur),
          BASE_SHADOW_BLUR_RANGE.min,
          BASE_SHADOW_BLUR_RANGE.max
        ) / 2,
      color: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      opacity: rgb.a,
    },
  };
}

/**
 * React 组件阴影专用滤镜名：只输出阴影（不合并源图形），
 * 供 body 垫底矩形使用——矩形本身被滤镜输出替换，仅显示阴影。
 * 滤镜实现在 shadowFilters.ts（编辑器画布与 viewer 启动时注册）。
 */
export const REACT_SHADOW_FILTER = "lwShadow";

/** 原生图形阴影滤镜：输出阴影并合并源图形。 */
export const NATIVE_SHADOW_FILTER = "lwDropShadow";

/** React 组件的阴影滤镜参数，与 nativeShadowFilter 数值口径一致。 */
export function reactShadowFilter(values: AttributeValues) {
  return {
    name: REACT_SHADOW_FILTER,
    args: nativeShadowFilter(values).args,
  };
}

/**
 * 将 React 组件（shape-*）的基础阴影映射到 SVG 滤镜层：
 * CSS box-shadow 会被 foreignObject 的 overflow: hidden 裁剪，
 * 阴影必须画在 foreignObject 之外的 body 垫底矩形上才可见。
 */
export function applyReactBaseShadow(cell: Cell, values: AttributeValues): void {
  if (!cell || typeof cell.attr !== "function") return;
  const current = cell.attr("body/filter") as { name?: string } | null | undefined;
  if (values.baseShadow === true) {
    cell.attr("body/filter", reactShadowFilter(values) as never);
    // 垫底矩形的填充仅用于提供滤镜的 SourceAlpha，滤镜输出会替换矩形本身
    cell.attr("body/fill", "#000000");
  } else if (current && current.name === REACT_SHADOW_FILTER) {
    cell.attr("body/filter", null);
    cell.attr("body/fill", null);
  }
}

export interface ApplyNativeBaseStyleOptions {
  /**
   * 仅应用非默认值，用于首次装载节点或修改单个字段时，
   * 避免把未配置的默认基础样式写入节点而改变原生图形自带的描边等属性。
   */
  onlyNonDefault?: boolean;
  /**
   * 强制应用的字段键：即使字段回到默认值也要写回节点，
   * 用于用户显式修改某个基础样式字段（如把圆角改回 0、关闭阴影）。
   */
  forceKeys?: readonly string[];
}

/**
 * 将基础样式映射到原生 X6 图形（rect / circle / polygon / path 等）的 SVG attrs。
 * React 组件（shape-*）由 RuntimeComponentShell 通过 CSS 表面层渲染，不调用本函数。
 */
export function applyNativeBaseStyle(
  cell: Cell,
  values: AttributeValues,
  options: ApplyNativeBaseStyleOptions = {}
): void {
  if (!cell || typeof cell.attr !== "function") return;
  const onlyNonDefault = options.onlyNonDefault === true;
  const forceKeys = options.forceKeys ?? [];
  const shouldApply = (key: string, isDefault: boolean) =>
    !onlyNonDefault || forceKeys.includes(key) || !isDefault;
  const attr = (path: string, value: unknown) => {
    cell.attr(path, value as never);
  };
  const remove = (path: string) => {
    cell.attr(path, null);
  };

  // 填充色：默认 transparent 不覆盖原生图形自带的填充
  const fill = typeof values.baseFill === "string" ? values.baseFill.trim() : "";
  if (fill && shouldApply(BASE_FILL_KEY, fill === BASE_STYLE_DEFAULTS.baseFill)) {
    attr("body/fill", isVisibleBaseColor(fill) ? fill : "transparent");
  }

  // 边框：颜色、宽度、线型；默认 transparent 不覆盖原生图形自带的描边
  const strokeRaw = typeof values.baseStroke === "string" ? values.baseStroke.trim() : "";
  const strokeConfigured = hasStrokeConfigured(strokeRaw);
  if (shouldApply(BASE_STROKE_KEY, !strokeConfigured)) {
    const strokeVisible = isVisibleBaseColor(strokeRaw);
    attr("body/stroke", strokeVisible ? strokeRaw : "transparent");
    if (strokeVisible) {
      const width = clamp(
        finiteNumber(values.baseStrokeWidth, BASE_STYLE_DEFAULTS.baseStrokeWidth),
        BASE_STROKE_WIDTH_RANGE.min,
        BASE_STROKE_WIDTH_RANGE.max
      );
      attr("body/strokeWidth", width);
      const dash = baseStrokeDasharray(values.baseStrokeStyle);
      if (dash) attr("body/strokeDasharray", dash);
      else remove("body/strokeDasharray");
    } else {
      remove("body/strokeDasharray");
    }
  }

  // 圆角：仅矩形有 rx/ry
  if (cell.shape === NATIVE_RADIUS_SHAPE) {
    const radius = clamp(
      finiteNumber(values.baseRadius, BASE_STYLE_DEFAULTS.baseRadius),
      BASE_RADIUS_RANGE.min,
      BASE_RADIUS_RANGE.max
    );
    if (shouldApply(BASE_RADIUS_KEY, radius === 0)) {
      attr("body/rx", radius);
      attr("body/ry", radius);
    }
  }

  // 整体不透明度：同时作用于图形与文字
  const opacityPercent = clamp(
    finiteNumber(values.baseOpacity, BASE_STYLE_DEFAULTS.baseOpacity),
    0,
    100
  );
  if (shouldApply(BASE_OPACITY_KEY, opacityPercent >= 100)) {
    if (opacityPercent < 100) {
      const style = { opacity: opacityPercent / 100 };
      attr("body/style", style);
      attr("text/style", style);
    } else {
      remove("body/style");
      remove("text/style");
    }
  }

  // 阴影：使用 X6 内置 dropShadow filter
  if (shouldApply(BASE_SHADOW_KEY, values.baseShadow !== true)) {
    if (values.baseShadow === true) {
      attr("body/filter", nativeShadowFilter(values));
    } else {
      remove("body/filter");
    }
  }
}
