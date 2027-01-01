import { describe, expect, it } from "vitest";
import { normalizeIndicatorOptions } from "/@/components/attrs/editors/IndicatorLightAttrEditor";
import { IndicatorLight } from "/@/plugins/form/indicatorLight";
import { createComponentValues } from "/@/components/attrs/schema/values";

describe("指示灯触发条件归一化", () => {
  it("开关量缺省为 true/false 两态", () => {
    expect(normalizeIndicatorOptions("boolean")).toEqual([false, true]);
  });

  it("开关量保留已有条件", () => {
    expect(normalizeIndicatorOptions("boolean", [true, false])).toEqual([
      true,
      false,
    ]);
  });

  it("模拟量缺省为两个默认区间", () => {
    expect(normalizeIndicatorOptions("number")).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });

  it("模拟量旧单值条件转换为等值区间", () => {
    expect(normalizeIndicatorOptions("number", [1, 2, 5])).toEqual([
      [1, 1],
      [2, 2],
      [5, 5],
    ]);
  });

  it("模拟量保留区间条件", () => {
    expect(normalizeIndicatorOptions("number", [[0, 10], [20, 30]])).toEqual([
      [0, 10],
      [20, 30],
    ]);
  });
});

describe("指示灯插件字段", () => {
  it("默认值为开关量两态且保留必需数据键", () => {
    const plugin = new IndicatorLight();
    const fields = plugin.getResolvedFields();
    const pattern = fields.find((field) => field.key === "pattern");
    expect(pattern?.type).toBe("indicatorlight");
    const values = createComponentValues(fields).pattern as Record<
      string,
      unknown
    >;
    expect(values.dataType).toBe("boolean");
    expect(values.options).toEqual([false, true]);
    expect(values.currentPattern).toBe("indicator.pattern.color");
    expect(Array.isArray(values.labelData)).toBe(true);
    expect(Array.isArray(values.colorData)).toBe(true);
  });
});
