import { describe, expect, it } from "vitest";
import { createComponentValues } from "/@/components/attrs/schema/values";
import { translate } from "/@/utils/translate";
import { Barchart } from "/@/plugins/chart/bar";
import { Linechart } from "/@/plugins/chart/line";
import { Piechart } from "/@/plugins/chart/pie";
import { Radarchart } from "/@/plugins/chart/radar";
import { Funnelplotchart } from "/@/plugins/chart/funnelplot";
import ScatterChartPlugin from "/@/plugins/chart/scatter";
import PictorialBarChartPlugin from "/@/plugins/chart/pictorialBar";
import ThemeRiverChartPlugin from "/@/plugins/chart/themeRiver";
import HeatmapChartPlugin from "/@/plugins/chart/heatmap";
import TreemapChartPlugin from "/@/plugins/chart/treemap";
import SunburstChartPlugin from "/@/plugins/chart/sunburst";
import SankeyChartPlugin from "/@/plugins/chart/sankey";
import CandlestickChartPlugin from "/@/plugins/chart/candlestick";
import { Dishchart } from "/@/plugins/chart/dashboard";
import {
  buildBarOption,
  buildCandlestickOption,
  buildFunnelOption,
  buildHeatmapOption,
  buildLineOption,
  buildPictorialBarOption,
  buildPieOption,
  buildRadarOption,
  buildSankeyOption,
  buildScatterOption,
  buildSunburstOption,
  buildThemeRiverOption,
  buildTreemapOption,
} from "/@/plugins/chart/chartOptions";

type ChartPlugin = {
  id: string;
  getResolvedFields: () => ReturnType<
    InstanceType<typeof Barchart>["getResolvedFields"]
  >;
};

const builders: {
  plugin: ChartPlugin;
  build?: (values: LooseObject) => unknown;
  expectSeries?: boolean;
}[] = [
  { plugin: new Barchart(), build: buildBarOption },
  { plugin: new Linechart(), build: buildLineOption },
  { plugin: new Piechart(), build: buildPieOption },
  { plugin: new Radarchart(), build: buildRadarOption },
  { plugin: new Funnelplotchart(), build: buildFunnelOption },
  { plugin: new ScatterChartPlugin(), build: buildScatterOption },
  { plugin: new PictorialBarChartPlugin(), build: buildPictorialBarOption },
  { plugin: new ThemeRiverChartPlugin(), build: buildThemeRiverOption },
  { plugin: new HeatmapChartPlugin(), build: buildHeatmapOption },
  { plugin: new TreemapChartPlugin(), build: buildTreemapOption },
  { plugin: new SunburstChartPlugin(), build: buildSunburstOption },
  { plugin: new SankeyChartPlugin(), build: buildSankeyOption },
  { plugin: new CandlestickChartPlugin(), build: buildCandlestickOption },
  { plugin: new Dishchart() },
];

const allCharts = builders.map((entry) => entry.plugin);

function defaultsOf(plugin: ChartPlugin): LooseObject {
  const fields = plugin.getResolvedFields();
  return createComponentValues(fields) as LooseObject;
}

describe("图表属性字段完整性", () => {
  it("所有图表都提供数据项颜色（或等价色带）与字体颜色、字号、字体配置", () => {
    allCharts.forEach((plugin) => {
      const keys = plugin.getResolvedFields().map((field) => field.key);
      if (plugin.id === "shape-dashboard") {
        // 仪表盘沿用原有的数值/刻度颜色与字号字段
        ["chartColor", "chartSize", "scaleColor", "scaleSize"].forEach((key) => {
          expect(keys, `${plugin.id}:${key}`).toContain(key);
        });
        return;
      }
      ["itemFontColor", "itemFontSize", "itemFontFamily"].forEach((key) => {
        expect(keys, `${plugin.id}:${key}`).toContain(key);
      });
      const hasColor = ["itemColor", "areaColor", "upColor", "lowColor"].some(
        (key) => keys.includes(key)
      );
      expect(hasColor, plugin.id).toBe(true);
      expect(keys, plugin.id).not.toContain("labelColor");
    });
  });

  it("每个字段的标签与选项文案完整，选项值唯一且非空", () => {
    allCharts.forEach((plugin) => {
      plugin.getResolvedFields().forEach((field) => {
        expect(field.label, `${plugin.id}:${field.key}`).toBeTruthy();
        if (!field.options) return;
        expect(field.options.length, `${plugin.id}:${field.key}`).toBeGreaterThan(0);
        const values = field.options.map((option) => String(option.value));
        expect(new Set(values).size, `${plugin.id}:${field.key}`).toBe(values.length);
        field.options.forEach((option) => {
          expect(String(option.value), `${plugin.id}:${field.key}`).not.toBe("");
          expect(option.label, `${plugin.id}:${field.key}:${String(option.value)}`).toBeTruthy();
        });
      });
    });
  });
});

describe("图表每个选项与开关都能生成有效配置", () => {
  builders.forEach(({ plugin, build }) => {
    if (!build) return;

    it(`${plugin.id} 默认值可生成 series 配置`, () => {
      const option = build(defaultsOf(plugin)) as LooseObject;
      expect(option).toBeTruthy();
      expect(Array.isArray(option.series)).toBe(true);
      expect((option.series as unknown[]).length).toBeGreaterThan(0);
    });

    it(`${plugin.id} 下拉选项逐个生效且不报错`, () => {
      const fields = plugin.getResolvedFields();
      const defaults = defaultsOf(plugin);
      fields.forEach((field) => {
        if (!field.options?.length) return;
        field.options.forEach((option) => {
          const values = { ...defaults, [field.key]: option.value };
          expect(
            () => build(values),
            `${plugin.id}:${field.key}=${String(option.value)}`
          ).not.toThrow();
          const result = build(values) as LooseObject;
          expect(Array.isArray(result.series), `${plugin.id}:${field.key}`).toBe(true);
        });
      });
    });

    it(`${plugin.id} 开关切换与数值修改后仍能正常渲染`, () => {
      const fields = plugin.getResolvedFields();
      const defaults = defaultsOf(plugin);
      fields.forEach((field) => {
        if (field.type === "switch") {
          [true, false].forEach((value) => {
            const result = build({ ...defaults, [field.key]: value }) as LooseObject;
            expect(Array.isArray(result.series), `${plugin.id}:${field.key}`).toBe(true);
          });
        }
        if (field.type === "numberInput") {
          const base = Number(field.defaultValue ?? 1);
          const min = field.min ?? -Infinity;
          const max = field.max ?? Infinity;
          const next = Math.min(max, Math.max(min, base + 4));
          const alt = next === base ? base - 1 : next;
          const result = build({ ...defaults, [field.key]: alt }) as LooseObject;
          expect(Array.isArray(result.series), `${plugin.id}:${field.key}`).toBe(true);
        }
      });
    });

    it(`${plugin.id} 所有开关同时取反、所有下拉取末项后仍生成配置`, () => {
      const fields = plugin.getResolvedFields();
      const values: LooseObject = { ...defaultsOf(plugin) };
      fields.forEach((field) => {
        if (field.type === "switch") {
          values[field.key] = !values[field.key];
        }
        if (field.options?.length) {
          values[field.key] = field.options[field.options.length - 1]?.value;
        }
      });
      const result = build(values) as LooseObject;
      expect(result).toBeTruthy();
      expect(Array.isArray(result.series)).toBe(true);
    });
  });
});
