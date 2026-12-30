import React, {
  createContext,
  forwardRef,
  useContext,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react";

/**
 * 轻量 Row/Col 布局组件。
 *
 * 为什么要替换 antd 的 Row/Col：
 * antd 6.3.6 的 Row 会调用 useBreakpoint(true)，通过响应式观察器订阅所有断点。
 * 该版本在 React 19 下用 forceUpdate 驱动订阅，配置面板中同时存在大量 Row 时，
 * 断点变化会在同一轮更新里触发大量无意义的 setState，出现
 * “Maximum update depth exceeded”。antd 6.7+ 已改为 useSyncExternalStore 修复。
 *
 * 这里的实现只覆盖本项目实际使用的 Grid 能力：静态 span / gutter / align / justify /
 * offset / flex / wrap，不订阅媒体查询，因此不会产生该更新循环。
 */

type GutterUnit = number | string;
type Gutter = GutterUnit | [GutterUnit, GutterUnit | undefined] | Partial<Record<string, GutterUnit>>;

type RowAlign = "top" | "middle" | "bottom" | "stretch";
type RowJustify =
  | "start"
  | "end"
  | "center"
  | "space-around"
  | "space-between"
  | "space-evenly";

const BREAKPOINTS = ["xs", "sm", "md", "lg", "xl", "xxl", "xxxl"];

const alignMap: Record<RowAlign, CSSProperties["alignItems"]> = {
  top: "flex-start",
  middle: "center",
  bottom: "flex-end",
  stretch: "stretch",
};

const justifyMap: Record<RowJustify, CSSProperties["justifyContent"]> = {
  start: "flex-start",
  end: "flex-end",
  center: "center",
  "space-around": "space-around",
  "space-between": "space-between",
  "space-evenly": "space-evenly",
};

interface GridRowContextValue {
  gutter?: [GutterUnit, GutterUnit];
  wrap?: boolean;
}

const GridRowContext = createContext<GridRowContextValue>({});

const resolveResponsiveValue = <T,>(
  value: T | Partial<Record<string, T>> | undefined
): T | undefined => {
  if (value == null) return undefined;
  if (typeof value !== "object") return value as T;
  for (const breakpoint of BREAKPOINTS) {
    const current = (value as Partial<Record<string, T>>)[breakpoint];
    if (current !== undefined) return current;
  }
  return undefined;
};

const normalizeGutter = (
  gutter: Gutter | undefined
): [GutterUnit | undefined, GutterUnit | undefined] => {
  if (gutter == null) return [undefined, undefined];
  if (typeof gutter === "number" || typeof gutter === "string") {
    return [gutter, undefined];
  }
  if (Array.isArray(gutter)) {
    return [gutter[0], gutter[1]];
  }
  // 响应式 gutter 对象：不订阅媒体查询，取第一个已定义的断点值
  for (const breakpoint of BREAKPOINTS) {
    if (gutter[breakpoint] !== undefined) {
      return [gutter[breakpoint], undefined];
    }
  }
  return [undefined, undefined];
};

const halfGutter = (value: GutterUnit | undefined, negative = false) => {
  if (value === undefined) return undefined;
  const expression = typeof value === "number" ? `${value / 2}px` : `calc(${value} / 2)`;
  return negative ? (typeof value === "number" ? `${-value / 2}px` : `calc(${value} / -2)`) : expression;
};

const parseFlex = (flex: string | number) => {
  if (flex === "auto") return "1 1 auto";
  if (typeof flex === "number") return `${flex} ${flex} auto`;
  if (/^\d+(\.\d+)?(px|em|rem|%)$/.test(flex)) return `0 0 ${flex}`;
  return flex;
};

export interface RowProps extends Omit<HTMLAttributes<HTMLDivElement>, "align"> {
  gutter?: Gutter;
  align?: RowAlign | Partial<Record<string, RowAlign>>;
  justify?: RowJustify | Partial<Record<string, RowJustify>>;
  wrap?: boolean;
  children?: ReactNode;
}

export const Row = forwardRef<HTMLDivElement, RowProps>(
  (
    { gutter, align, justify, wrap, className, style, children, ...rest },
    ref
  ) => {
    const [gutterH, gutterV] = normalizeGutter(gutter);
    const mergedAlign = resolveResponsiveValue(align);
    const mergedJustify = resolveResponsiveValue(justify);

    const rowStyle: CSSProperties = {
      display: "flex",
      flexWrap: wrap === false ? "nowrap" : "wrap",
      minWidth: 0,
      ...(gutterH !== undefined
        ? { marginInline: halfGutter(gutterH, true) }
        : undefined),
      ...(gutterV !== undefined ? { rowGap: gutterV } : undefined),
      ...(mergedAlign ? { alignItems: alignMap[mergedAlign] ?? mergedAlign } : undefined),
      ...(mergedJustify
        ? { justifyContent: justifyMap[mergedJustify] ?? mergedJustify }
        : undefined),
      ...style,
    };

    return (
      <GridRowContext.Provider
        value={{
          gutter: gutterH !== undefined || gutterV !== undefined
            ? [gutterH ?? 0, gutterV ?? 0]
            : undefined,
          wrap,
        }}
      >
        <div
          ref={ref}
          className={["ant-row", className].filter(Boolean).join(" ")}
          style={rowStyle}
          {...rest}
        >
          {children}
        </div>
      </GridRowContext.Provider>
    );
  }
);
Row.displayName = "Row";

export interface ColProps extends Omit<HTMLAttributes<HTMLDivElement>, "span"> {
  span?: number;
  offset?: number;
  order?: number;
  push?: number;
  pull?: number;
  flex?: string | number;
  children?: ReactNode;
  // 兼容 antd Col 的响应式 props，本实现不订阅媒体查询
  xs?: unknown;
  sm?: unknown;
  md?: unknown;
  lg?: unknown;
  xl?: unknown;
  xxl?: unknown;
  xxxl?: unknown;
}

export const Col = forwardRef<HTMLDivElement, ColProps>(
  (
    {
      span,
      offset,
      order,
      push,
      pull,
      flex,
      style,
      className,
      children,
      xs: _xs,
      sm: _sm,
      md: _md,
      lg: _lg,
      xl: _xl,
      xxl: _xxl,
      xxxl: _xxxl,
      ...rest
    },
    ref
  ) => {
    const { gutter, wrap } = useContext(GridRowContext);
    const gutterH = gutter?.[0];

    const colStyle: CSSProperties = {
      position: "relative",
      minHeight: 1,
      boxSizing: "border-box",
      ...(gutterH ? { paddingInline: halfGutter(gutterH) } : undefined),
      ...(span !== undefined
        ? {
            flex: `0 0 ${(span / 24) * 100}%`,
            maxWidth: `${(span / 24) * 100}%`,
          }
        : undefined),
      ...(offset !== undefined
        ? { marginInlineStart: `${(offset / 24) * 100}%` }
        : undefined),
      ...(flex !== undefined ? { flex: parseFlex(flex) } : undefined),
      ...(order !== undefined ? { order } : undefined),
      ...(push !== undefined ? { left: `${(push / 24) * 100}%` } : undefined),
      ...(pull !== undefined ? { right: `${(pull / 24) * 100}%` } : undefined),
      ...(flex !== undefined && wrap === false ? { minWidth: 0 } : undefined),
      ...style,
    };

    return (
      <div
        ref={ref}
        className={["ant-col", className].filter(Boolean).join(" ")}
        style={colStyle}
        {...rest}
      >
        {children}
      </div>
    );
  }
);
Col.displayName = "Col";

export default { Row, Col };
