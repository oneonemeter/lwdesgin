import { describe, expect, it } from "vitest";
import { createComponentValues } from "/@/components/attrs/schema/values";
import { AttributeType } from "/@/components/attrs/core/types";
import { Barchart } from "/@/plugins/chart/bar";
import { Linechart } from "/@/plugins/chart/line";
import { Piechart } from "/@/plugins/chart/pie";
import { Radarchart } from "/@/plugins/chart/radar";
import { Funnelplotchart } from "/@/plugins/chart/funnelplot";
import ScatterChartPlugin from "/@/plugins/chart/scatter";
import PictorialBarChartPlugin from "/@/plugins/chart/pictorialBar";
import ThemeRiverChartPlugin from "/@/plugins/chart/themeRiver";
import TreemapChartPlugin from "/@/plugins/chart/treemap";
import SunburstChartPlugin from "/@/plugins/chart/sunburst";
import SankeyChartPlugin from "/@/plugins/chart/sankey";
import {
  groupScatterPoints,
  normalizeItemColorMap,
  parseScatterPoints,
  pickItemColorOverride,
  resolveItemColor,
} from "/@/plugins/chart/chartData";
import {
  buildBarOption,
  buildFunnelOption,
  buildLineOption,
  buildPictorialBarOption,
  buildPieOption,
  buildSankeyOption,
  buildScatterOption,
  buildSunburstOption,
  buildThemeRiverOption,
  buildTreemapOption,
} from "/@/plugins/chart/chartOptions";

const multiItemPlugins = [
  new Barchart(),
  new Linechart(),
  new Piechart(),
  new Funnelplotchart(),
  new ScatterChartPlugin(),
  new PictorialBarChartPlugin(),
  new ThemeRiverChartPlugin(),
  new TreemapChartPlugin(),
  new SunburstChartPlugin(),
  new SankeyChartPlugin(),
];

type Resolver = (
  values: LooseObject
) => { name: string; color: string; key?: string }[];

function itemColorsField(plugin: (typeof multiItemPlugins)[number]) {
  return plugin
    .getResolvedFields()
    .find((field) => field.key === "itemColors");
}

describe("分项颜色解析工具", () => {
  it("按名称、序号覆盖内联颜色与主色/色板", () => {
    // 无覆盖：首项使用主色，其余使用默认色板
    expect(resolveItemColor(undefined, "A", 0, "#aa0000")).toBe("#aa0000");
    expect(resolveItemColor(undefined, "B", 1, "#aa0000")).toBe("#57C181");
    // 数据内联颜色优先于色板
    expect(resolveItemColor(undefined, "A", 0, "#aa0000", "#112233")).toBe(
      "#112233"
    );
    // 分项覆盖优先于内联颜色与主色
    expect(
      resolveItemColor({ A: "#445566" }, "A", 0, "#aa0000", "#112233")
    ).toBe("#445566");
    // 支持按序号覆盖，名称不存在时命中序号
    expect(resolveItemColor({ 1: "#778899" }, "B", 1, "#aa0000")).toBe(
      "#778899"
    );
    // 非法值被忽略
    expect(
      resolveItemColor({ A: "  ", B: 123 }, "B", 1, "#aa0000")
    ).toBe("#57C181");
  });

  it("过滤分项颜色映射中的非法值", () => {
    expect(normalizeItemColorMap({ A: "#fff", B: "", C: 1 })).toEqual({
      A: "#fff",
    });
    expect(normalizeItemColorMap(["#fff"])).toEqual({});
    expect(normalizeItemColorMap(null)).toEqual({});
  });

  it("pickItemColorOverride 优先名称再按序号", () => {
    expect(pickItemColorOverride({ A: "#111111", 1: "#222222" }, "A", 1)).toBe(
      "#111111"
    );
    expect(pickItemColorOverride({ 1: "#222222" }, "B", 1)).toBe("#222222");
    expect(pickItemColorOverride(undefined, "A", 0)).toBeUndefined();
  });

  it("散点分组保持首次出现顺序", () => {
    const points = parseScatterPoints("1,2,3,A\n4,5,6,B\n7,8,9,A");
    expect(groupScatterPoints(points, "默认").map(([name]) => name)).toEqual([
      "A",
      "B",
    ]);
  });
});

describe("多数据项图表提供分项颜色字段", () => {
  multiItemPlugins.forEach((plugin) => {
    it(`${plugin.id} 输出 itemColors 字段并可按数据项解析颜色`, () => {
      const fields = plugin.getResolvedFields();
      const field = itemColorsField(plugin);
      expect(field, `${plugin.id}:itemColors`).toBeTruthy();
      expect(field?.type).toBe(AttributeType.ItemColors);
      expect(field?.defaultValue).toEqual({});
      expect(typeof field?.label).toBe("string");
      expect(field?.label).toBeTruthy();
      const resolve = field?.props?.resolveItems as Resolver | undefined;
      expect(typeof resolve, `${plugin.id}:resolveItems`).toBe("function");

      const values = createComponentValues(fields) as LooseObject;
      const items = resolve!(values);
      expect(items.length, plugin.id).toBeGreaterThan(0);
      items.forEach((item) => {
        expect(item.name, plugin.id).toBeTruthy();
        expect(item.color, `${plugin.id}:${item.name}`).toBeTruthy();
      });

      const firstName = items[0].key ?? items[0].name;
      const overridden = resolve!({
        ...values,
        itemColors: { [firstName]: "#123456" },
      });
      expect(overridden[0].color).toBe("#123456");
    });
  });

  it("不提供数据项主色的图表不输出 itemColors 字段", () => {
    const radar = new Radarchart();
    expect(
      radar.getResolvedFields().map((field) => field.key)
    ).not.toContain("itemColors");
  });
});

describe("分项颜色在图表配置中生效", () => {
  it("饼图、柱状图、漏斗图按数据项名称覆盖颜色", () => {
    const items = "A|10|#111111\nB|20\nC|30";
    const itemColors = { A: "#aa0000", B: "#bb0000", 2: "#cc0000" };

    const pie = buildPieOption({ items, itemColors }) as LooseObject;
    expect(
      ((pie.series as LooseObject[])[0].data as LooseObject[]).map(
        (item) => item.itemStyle
      )
    ).toEqual([
      { color: "#aa0000" },
      { color: "#bb0000" },
      { color: "#cc0000" },
    ]);

    const bar = buildBarOption({ items, itemColors }) as LooseObject;
    expect(
      ((bar.series as LooseObject[])[0].data as LooseObject[]).map(
        (item) => item.itemStyle
      )
    ).toEqual([
      { color: "#aa0000" },
      { color: "#bb0000" },
      { color: "#cc0000" },
    ]);

    const funnel = buildFunnelOption({ items, itemColors }) as LooseObject;
    expect(
      ((funnel.series as LooseObject[])[0].data as LooseObject[]).map(
        (item) => item.itemStyle
      )
    ).toEqual([
      { color: "#aa0000" },
      { color: "#bb0000" },
      { color: "#cc0000" },
    ]);
  });

  it("象形柱图按数据项覆盖颜色", () => {
    const option = buildPictorialBarOption({
      items: "A|10\nB|20",
      itemColors: { B: "#00ff00" },
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series.data).toEqual([
      { value: 10, itemStyle: { color: "#386db3" } },
      { value: 20, itemStyle: { color: "#00ff00" } },
    ]);
  });

  it("折线图按系列名覆盖颜色", () => {
    const option = buildLineOption({
      categories: "负荷|流量",
      rows: "08:00|1|2\n09:00|3|4",
      itemColors: { 流量: "#123456" },
    }) as LooseObject;
    const series = option.series as LooseObject[];
    expect(series[0].lineStyle).toMatchObject({ color: "#386db3" });
    expect(series[1].lineStyle).toMatchObject({ color: "#123456" });
    expect(series[1].itemStyle).toMatchObject({ color: "#123456" });
  });

  it("主题河流图按分类覆盖色带颜色", () => {
    const option = buildThemeRiverOption({
      categories: "A|B",
      rows: "2026-12-01|1|2\n2026-12-02|3|4",
      itemColors: { B: "#123456" },
    }) as LooseObject;
    expect(option.color).toEqual(["#386db3", "#123456"]);
  });

  it("散点图按系列覆盖颜色", () => {
    const option = buildScatterOption({
      points: "1,2,3,A\n4,5,6,B",
      itemColors: { B: "#123456" },
    }) as LooseObject;
    const series = option.series as LooseObject[];
    expect(series[0].itemStyle).toMatchObject({ color: "#386db3" });
    expect(series[1].itemStyle).toMatchObject({ color: "#123456" });
  });

  it("散点图无系列名时按散点序号逐点覆盖颜色", () => {
    const option = buildScatterOption({
      points: "1,2\n3,4\n5,6",
      itemColors: { 1: "#123456", 2: "#abcdef" },
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(
      (series.data as LooseObject[]).map((point) => point.itemStyle)
    ).toEqual([
      { color: "#386db3" },
      { color: "#123456" },
      { color: "#abcdef" },
    ]);
  });

  it("桑基图按节点覆盖颜色", () => {
    const option = buildSankeyOption({
      links: "A|B|10\nB|C|6",
      itemColors: { B: "#123456" },
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(
      (series.data as LooseObject[]).map((node) => node.itemStyle)
    ).toEqual([
      { color: "#386db3" },
      { color: "#123456" },
      { color: "#2CABE2" },
    ]);
  });

  it("矩形树图与旭日图按顶层节点覆盖颜色，未覆盖时保留默认层级配色", () => {
    const data = "供暖/一次网|260\n制冷/机组|120";
    const plain = buildTreemapOption({ data }) as LooseObject;
    expect(
      (((plain.series as LooseObject[])[0].data as LooseObject[])[0])
    ).toEqual({ name: "供暖", children: [{ name: "一次网", value: 260 }] });

    const treemap = buildTreemapOption({
      data,
      itemColors: { 制冷: "#123456" },
    }) as LooseObject;
    const treemapData = (treemap.series as LooseObject[])[0].data as LooseObject[];
    expect(treemapData[0].itemStyle).toBeUndefined();
    expect(treemapData[1].itemStyle).toEqual({ color: "#123456" });

    const sunburst = buildSunburstOption({
      data,
      itemColors: { 供暖: "#abcdef" },
    }) as LooseObject;
    const sunburstData = (sunburst.series as LooseObject[])[0]
      .data as LooseObject[];
    expect(sunburstData[0].itemStyle).toEqual({ color: "#abcdef" });
    expect(sunburstData[1].itemStyle).toBeUndefined();
  });
});
