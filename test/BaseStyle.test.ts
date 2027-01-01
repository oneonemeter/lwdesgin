import { describe, expect, it } from "vitest";
import type { Cell } from "@antv/x6";
import {
  applyNativeBaseStyle,
  applyReactBaseShadow,
  baseFillField,
  baseStyleFields,
  BASE_FILL_KEY,
  BASE_RADIUS_KEY,
  BASE_SHADOW_BLUR_KEY,
  BASE_SHADOW_COLOR_KEY,
  BASE_SHADOW_KEY,
  BASE_SHADOW_X_KEY,
  BASE_SHADOW_Y_KEY,
  BASE_STROKE_KEY,
  BASE_STROKE_STYLE_KEY,
  BASE_STROKE_WIDTH_KEY,
  BASE_STYLE_DEFAULTS,
  BASE_STYLE_KEYS,
  isBaseStyleKey,
  isVisibleBaseColor,
  reactShadowFilter,
  resolveBaseStyle,
} from "/@/components/attrs/schema";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";

type FieldLike = {
  key: string;
  label?: string;
  group?: string;
  order?: number;
  min?: number;
  max?: number;
  defaultValue?: unknown;
  options?: Array<{ value: string; label: string }>;
  visibleWhen?: (values: Record<string, unknown>) => boolean;
};

const fields = baseStyleFields() as unknown as FieldLike[];
const fieldOf = (key: string) => fields.find((field) => field.key === key);

describe("基础样式字段声明", () => {
  it("按固定顺序输出全部基础样式键并附带默认值", () => {
    expect(fields.map((field) => field.key)).toEqual([...BASE_STYLE_KEYS]);
    expect(BASE_STYLE_DEFAULTS).toMatchObject({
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
    });
    expect(fields.every((field) => field.label)).toBe(true);
    expect(
      fields.every((field) => field.group === translate("attr.group.basicStyle"))
    ).toBe(true);
    expect(isBaseStyleKey("baseStroke")).toBe(true);
    expect(isBaseStyleKey("title")).toBe(false);
    expect((baseFillField() as unknown as FieldLike).key).toBe(BASE_FILL_KEY);
  });

  it("边框宽度与线型仅在设置边框颜色后显示，阴影参数仅在开启阴影后显示", () => {
    const width = fieldOf(BASE_STROKE_WIDTH_KEY);
    const style = fieldOf(BASE_STROKE_STYLE_KEY);
    const shadowColor = fieldOf(BASE_SHADOW_COLOR_KEY);
    const shadowBlur = fieldOf(BASE_SHADOW_BLUR_KEY);
    const shadowX = fieldOf(BASE_SHADOW_X_KEY);
    const shadowY = fieldOf(BASE_SHADOW_Y_KEY);

    expect(width?.visibleWhen?.({ baseStroke: "transparent" })).toBe(false);
    expect(width?.visibleWhen?.({ baseStroke: "" })).toBe(false);
    expect(width?.visibleWhen?.({ baseStroke: "#ff0000" })).toBe(true);
    expect(style?.visibleWhen?.({ baseStroke: "rgba(255, 0, 0, 0.5)" })).toBe(true);

    expect(shadowColor?.visibleWhen?.({ baseShadow: false })).toBe(false);
    expect(shadowBlur?.visibleWhen?.({})).toBe(false);
    expect(shadowColor?.visibleWhen?.({ baseShadow: true })).toBe(true);
    expect(shadowX?.visibleWhen?.({ baseShadow: true })).toBe(true);
    expect(shadowY?.visibleWhen?.({ baseShadow: true })).toBe(true);

    expect(fieldOf(BASE_SHADOW_KEY)?.label).toBeTruthy();
    expect(fieldOf(BASE_RADIUS_KEY)?.label).toBeTruthy();
    expect(width?.min).toBe(0);
    expect(width?.max).toBe(20);
  });

  it("边框线型提供实线、虚线、点线三个选项", () => {
    const options = fieldOf(BASE_STROKE_STYLE_KEY)?.options ?? [];
    expect(options.map((option) => option.value)).toEqual([
      "solid",
      "dashed",
      "dotted",
    ]);
    expect(options.map((option) => option.label)).toEqual([
      translate("attr.baseStrokeStyle.solid"),
      translate("attr.baseStrokeStyle.dashed"),
      translate("attr.baseStrokeStyle.dotted"),
    ]);
  });

  it("非矩形原生图形可关闭圆角字段", () => {
    const nativeFields = baseStyleFields({ includeRadius: false }).map(
      (field) => field.key
    );
    expect(nativeFields).not.toContain(BASE_RADIUS_KEY);
    expect(nativeFields).toContain(BASE_STROKE_KEY);
  });

  it("组件自定义同名字段不会覆盖基础样式且不会重复", () => {
    class Demo extends CommonComponentPlugin {
      id = "demo-base-style";
      name = "Demo";
      icon = "/demo.svg";
      fields = [
        {
          key: BASE_STROKE_KEY,
          label: "自定义边框",
          type: "colorInput" as const,
          defaultValue: "red",
        },
        {
          key: "title",
          label: "标题",
          type: "textInput" as const,
          defaultValue: "hi",
        },
      ];
    }
    const keys = new Demo().getResolvedFields().map((field) => field.key);
    expect(keys.filter((key) => key === BASE_STROKE_KEY)).toHaveLength(1);
    expect(keys[keys.indexOf(BASE_STROKE_KEY)]).toBe(BASE_STROKE_KEY);
    expect(keys.filter((key) => BASE_STYLE_KEYS.includes(key))).toHaveLength(
      BASE_STYLE_KEYS.length
    );
    expect(keys).toContain("title");
  });
});

describe("基础样式解析", () => {
  it("默认值不产生任何可见样式", () => {
    const resolved = resolveBaseStyle({ ...BASE_STYLE_DEFAULTS });
    expect(resolved.backdrop).toBeNull();
    expect(resolved.border).toBeNull();
    expect(resolved.radius).toBe(0);
    expect(resolved.opacity).toBe(1);
  });

  it("填充、边框、圆角、阴影与不透明度组合为独立图层样式", () => {
    const resolved = resolveBaseStyle({
      baseFill: "#112233",
      baseStroke: "#ff0000",
      baseStrokeWidth: 2,
      baseStrokeStyle: "dashed",
      baseRadius: 8,
      baseOpacity: 60,
      baseShadow: true,
      baseShadowColor: "#00000080",
      baseShadowBlur: 10,
      baseShadowX: 2,
      baseShadowY: 4,
    });
    expect(resolved.backdrop).toMatchObject({
      backgroundColor: "#112233",
      borderRadius: "8px",
    });
    // 阴影已迁移到 SVG 滤镜层（foreignObject 会裁剪 CSS box-shadow）
    expect(resolved.backdrop?.boxShadow).toBeUndefined();
    expect(resolved.border).toMatchObject({
      border: "2px dashed #ff0000",
      borderRadius: "8px",
    });
    expect(resolved.radius).toBe(8);
    expect(resolved.opacity).toBe(0.6);
  });

  it("透明边框、零宽度边框与透明填充都不绘制", () => {
    expect(
      resolveBaseStyle({
        ...BASE_STYLE_DEFAULTS,
        baseFill: "#00000000",
        baseStroke: "#ff0000",
        baseStrokeWidth: 0,
      })
    ).toMatchObject({ backdrop: null, border: null });

    expect(
      resolveBaseStyle({
        ...BASE_STYLE_DEFAULTS,
        baseFill: "rgba(0, 0, 0, 0)",
        baseStroke: "transparent",
        baseShadow: true,
        baseShadowBlur: 0,
        baseShadowColor: "#00000000",
      }).border
    ).toBeNull();
  });

  it("运行时绑定填充色优先于基础填充色", () => {
    const values = { ...BASE_STYLE_DEFAULTS, baseFill: "#111111" };
    expect(resolveBaseStyle(values, { fill: "#ff0000" }).backdrop).toMatchObject({
      backgroundColor: "#ff0000",
    });
    // 运行时绑定透明色时清除填充
    expect(resolveBaseStyle(values, { fill: "transparent" }).backdrop).toBeNull();
    expect(resolveBaseStyle(values).backdrop).toMatchObject({
      backgroundColor: "#111111",
    });
  });

  it("线型映射为对应 CSS border-style，并限制数值范围", () => {
    const base = { ...BASE_STYLE_DEFAULTS, baseStroke: "#000" };
    expect(resolveBaseStyle({ ...base, baseStrokeStyle: "dotted" }).border).toMatchObject({
      border: "1px dotted #000",
    });
    expect(
      resolveBaseStyle({ ...base, baseStrokeWidth: 999, baseRadius: -5, baseOpacity: 999 })
    ).toMatchObject({ radius: 0, opacity: 1 });
    expect(resolveBaseStyle({ ...base, baseStrokeWidth: 999 }).border).toMatchObject({
      border: "20px solid #000",
    });
  });

  it("isVisibleBaseColor 正确识别透明色与非法颜色", () => {
    expect(isVisibleBaseColor("#ff0000")).toBe(true);
    expect(isVisibleBaseColor("rgba(0, 0, 0, 0.5)")).toBe(true);
    expect(isVisibleBaseColor("#ff000080")).toBe(true);
    expect(isVisibleBaseColor("#ff000000")).toBe(false);
    expect(isVisibleBaseColor("transparent")).toBe(false);
    expect(isVisibleBaseColor("")).toBe(false);
    expect(isVisibleBaseColor(undefined)).toBe(false);
  });
});

function createMockCell(shape: string) {
  const calls: Array<[string, unknown]> = [];
  const attrs: Record<string, unknown> = {};
  const cell = {
    shape,
    attr: function (path: string, value?: unknown) {
      if (arguments.length >= 2) {
        calls.push([path, value]);
        attrs[path] = value;
        return;
      }
      return attrs[path];
    },
  };
  return { cell: cell as unknown as Cell, calls };
}

function attrMap(calls: Array<[string, unknown]>) {
  return Object.fromEntries(calls);
}

describe("原生图形基础样式映射", () => {
  it("仅应用非默认值：全默认时不写入任何 attrs", () => {
    const { cell, calls } = createMockCell("rect");
    applyNativeBaseStyle(cell, { ...BASE_STYLE_DEFAULTS }, { onlyNonDefault: true });
    expect(calls).toEqual([]);
  });

  it("矩形写入填充、边框、线型、圆角、透明度与阴影滤镜", () => {
    const { cell, calls } = createMockCell("rect");
    applyNativeBaseStyle(cell, {
      baseFill: "#112233",
      baseStroke: "#ff0000",
      baseStrokeWidth: 3,
      baseStrokeStyle: "dashed",
      baseRadius: 8,
      baseOpacity: 50,
      baseShadow: true,
      baseShadowColor: "#00000080",
      baseShadowBlur: 10,
      baseShadowX: 2,
      baseShadowY: 4,
    });
    const attrs = attrMap(calls);
    expect(attrs["body/fill"]).toBe("#112233");
    expect(attrs["body/stroke"]).toBe("#ff0000");
    expect(attrs["body/strokeWidth"]).toBe(3);
    expect(attrs["body/strokeDasharray"]).toEqual([6, 4]);
    expect(attrs["body/rx"]).toBe(8);
    expect(attrs["body/ry"]).toBe(8);
    expect(attrs["body/style"]).toEqual({ opacity: 0.5 });
    expect(attrs["text/style"]).toEqual({ opacity: 0.5 });
    expect(attrs["body/filter"]).toMatchObject({
      name: "lwDropShadow",
      args: { dx: 2, dy: 4, blur: 5, color: "rgb(0, 0, 0)", opacity: 128 / 255 },
    });
  });

  it("非矩形图形不写圆角，点线与实线正确映射", () => {
    const { cell, calls } = createMockCell("circle");
    applyNativeBaseStyle(cell, {
      ...BASE_STYLE_DEFAULTS,
      baseStroke: "#00ff00",
      baseStrokeStyle: "dotted",
      baseRadius: 12,
    });
    const attrs = attrMap(calls);
    expect(attrs["body/strokeDasharray"]).toEqual([1, 4]);
    expect(attrs["body/rx"]).toBeUndefined();
    expect(attrs["body/ry"]).toBeUndefined();

    const solid = createMockCell("circle");
    applyNativeBaseStyle(solid.cell, {
      ...BASE_STYLE_DEFAULTS,
      baseStroke: "#00ff00",
      baseStrokeStyle: "solid",
    });
    expect(attrMap(solid.calls)["body/strokeDasharray"]).toBeNull();
  });

  it("设置回默认值时清除透明边框、虚线、阴影与样式", () => {
    const { cell, calls } = createMockCell("rect");
    applyNativeBaseStyle(cell, {
      ...BASE_STYLE_DEFAULTS,
      baseStroke: "#ff0000",
      baseStrokeStyle: "dashed",
      baseShadow: true,
      baseOpacity: 50,
    });
    const restore = createMockCell("rect");
    applyNativeBaseStyle(restore.cell, { ...BASE_STYLE_DEFAULTS });
    const attrs = attrMap(restore.calls);
    expect(attrs["body/fill"]).toBe("transparent");
    expect(attrs["body/stroke"]).toBe("transparent");
    expect(attrs["body/strokeDasharray"]).toBeNull();
    expect(attrs["body/rx"]).toBe(0);
    expect(attrs["body/style"]).toBeNull();
    expect(attrs["text/style"]).toBeNull();
    expect(attrs["body/filter"]).toBeNull();
  });

  it("设置透明色时边框不显示", () => {
    const { cell, calls } = createMockCell("rect");
    applyNativeBaseStyle(cell, {
      ...BASE_STYLE_DEFAULTS,
      baseStroke: "#ff000000",
      baseFill: "#00000000",
    });
    const attrs = attrMap(calls);
    expect(attrs["body/fill"]).toBe("transparent");
    expect(attrs["body/stroke"]).toBe("transparent");
  });

  it("修改单个字段时默认描边不被清掉，只有强制字段回写默认值", () => {
    const { cell, calls } = createMockCell("rect");
    applyNativeBaseStyle(
      cell,
      { ...BASE_STYLE_DEFAULTS, baseFill: "#123456" },
      { onlyNonDefault: true, forceKeys: ["baseFill"] }
    );
    const attrs = attrMap(calls);
    expect(attrs["body/fill"]).toBe("#123456");
    expect(attrs["body/stroke"]).toBeUndefined();
    expect(attrs["body/rx"]).toBeUndefined();
    expect(attrs["body/filter"]).toBeUndefined();

    const radius = createMockCell("rect");
    applyNativeBaseStyle(
      radius.cell,
      { ...BASE_STYLE_DEFAULTS, baseRadius: 0 },
      { onlyNonDefault: true, forceKeys: ["baseRadius"] }
    );
    expect(attrMap(radius.calls)["body/rx"]).toBe(0);
    expect(attrMap(radius.calls)["body/ry"]).toBe(0);

    const shadow = createMockCell("rect");
    applyNativeBaseStyle(
      shadow.cell,
      { ...BASE_STYLE_DEFAULTS, baseShadow: false },
      { onlyNonDefault: true, forceKeys: ["baseShadow"] }
    );
    expect(attrMap(shadow.calls)["body/filter"]).toBeNull();

    const stroke = createMockCell("rect");
    applyNativeBaseStyle(
      stroke.cell,
      { ...BASE_STYLE_DEFAULTS, baseStroke: "transparent" },
      { onlyNonDefault: true, forceKeys: ["baseStroke"] }
    );
    expect(attrMap(stroke.calls)["body/stroke"]).toBe("transparent");
    expect(attrMap(stroke.calls)["body/strokeDasharray"]).toBeNull();
  });
});

describe("React 组件阴影滤镜", () => {
  it("开启阴影写入垫底矩形填充与阴影-only 滤镜", () => {
    const { cell, calls } = createMockCell("shape-textbox");
    applyReactBaseShadow(cell, {
      ...BASE_STYLE_DEFAULTS,
      baseShadow: true,
      baseShadowColor: "#00000080",
      baseShadowBlur: 10,
      baseShadowX: 2,
      baseShadowY: 4,
    });
    const attrs = attrMap(calls);
    expect(attrs["body/fill"]).toBe("#000000");
    expect(attrs["body/filter"]).toMatchObject({
      name: "lwShadow",
      args: { dx: 2, dy: 4, blur: 5, color: "rgb(0, 0, 0)", opacity: 128 / 255 },
    });
  });

  it("未开启阴影时不写入任何 attrs", () => {
    const { cell, calls } = createMockCell("shape-textbox");
    applyReactBaseShadow(cell, { ...BASE_STYLE_DEFAULTS });
    expect(calls).toEqual([]);
  });

  it("关闭阴影后清除滤镜与垫底填充，重复关闭不再写入", () => {
    const { cell, calls } = createMockCell("shape-textbox");
    applyReactBaseShadow(cell, { ...BASE_STYLE_DEFAULTS, baseShadow: true });
    expect(calls.length).toBe(2);
    applyReactBaseShadow(cell, { ...BASE_STYLE_DEFAULTS });
    const attrs = attrMap(calls);
    expect(attrs["body/filter"]).toBeNull();
    expect(attrs["body/fill"]).toBeNull();
    const count = calls.length;
    applyReactBaseShadow(cell, { ...BASE_STYLE_DEFAULTS });
    expect(calls.length).toBe(count);
  });

  it("reactShadowFilter 与原生滤镜参数口径一致", () => {
    const values = {
      ...BASE_STYLE_DEFAULTS,
      baseShadow: true,
      baseShadowColor: "#ff000080",
      baseShadowBlur: 8,
      baseShadowX: -3,
      baseShadowY: 6,
    };
    expect(reactShadowFilter(values)).toMatchObject({
      name: "lwShadow",
      args: {
        dx: -3,
        dy: 6,
        blur: 4,
        color: "rgb(255, 0, 0)",
        opacity: 128 / 255,
      },
    });
  });
});
