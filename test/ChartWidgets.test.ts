import { describe, expect, it } from "vitest";
import { createComponentValues } from "/@/components/attrs/schema/values";
import { translate } from "/@/utils/translate";
import ScatterChartPlugin from "/@/plugins/chart/scatter";
import PictorialBarChartPlugin from "/@/plugins/chart/pictorialBar";
import ThemeRiverChartPlugin from "/@/plugins/chart/themeRiver";
import HeatmapChartPlugin from "/@/plugins/chart/heatmap";
import TreemapChartPlugin from "/@/plugins/chart/treemap";
import SunburstChartPlugin from "/@/plugins/chart/sunburst";
import SankeyChartPlugin from "/@/plugins/chart/sankey";
import CandlestickChartPlugin from "/@/plugins/chart/candlestick";
import {
  parseHierarchy,
  parseMatrix,
  parseNamedValues,
  parseOhlc,
  parseSankey,
  parseScatterPoints,
  parseThemeRiver,
} from "/@/plugins/chart/chartData";
import {
  buildCandlestickOption,
  buildHeatmapOption,
  buildPictorialBarOption,
  buildSankeyOption,
  buildScatterOption,
  buildSunburstOption,
  buildThemeRiverOption,
  buildTreemapOption,
} from "/@/plugins/chart/chartOptions";

describe("八个新增图表插件声明", () => {
  const cases = [
    { plugin: new ScatterChartPlugin(), id: "shape-scatter", path: "points" },
    {
      plugin: new PictorialBarChartPlugin(),
      id: "shape-pictorial-bar",
      path: "items",
    },
    {
      plugin: new ThemeRiverChartPlugin(),
      id: "shape-theme-river",
      path: "rows",
    },
    { plugin: new HeatmapChartPlugin(), id: "shape-heatmap", path: "matrix" },
    { plugin: new TreemapChartPlugin(), id: "shape-treemap", path: "data" },
    { plugin: new SunburstChartPlugin(), id: "shape-sunburst", path: "data" },
    { plugin: new SankeyChartPlugin(), id: "shape-sankey", path: "links" },
    {
      plugin: new CandlestickChartPlugin(),
      id: "shape-candlestick",
      path: "data",
    },
  ];

  it("按 chart 分组注册，默认数据字段可绑定", () => {
    cases.forEach(({ plugin, id, path }) => {
      expect(plugin.id).toBe(id);
      expect(plugin.group).toBe(translate("plugins.chart"));
      expect(plugin.runtime).toMatchObject({
        valuePath: [path],
        valueType: "any",
      });
      expect(plugin.icon).toBeTruthy();
    });
  });

  it("字段默认值齐全且标签都有文案", () => {
    const values = createComponentValues(
      new ScatterChartPlugin().getResolvedFields()
    );
    expect(values).toMatchObject({
      symbolSize: 12,
      showTitle: true,
      isShow: false,
    });
    expect(String(values.points)).toContain("0,58");

    const pictorial = createComponentValues(
      new PictorialBarChartPlugin().getResolvedFields()
    );
    expect(pictorial).toMatchObject({
      symbol: "circle",
      symbolSize: 18,
      isShow: true,
    });
    expect(String(pictorial.items)).toContain("|");

    const heatmap = createComponentValues(
      new HeatmapChartPlugin().getResolvedFields()
    );
    expect(heatmap).toMatchObject({
      showVisualMap: true,
      isShow: false,
      lowColor: "#2563EB",
      highColor: "#F97316",
    });

    const candlestick = createComponentValues(
      new CandlestickChartPlugin().getResolvedFields()
    );
    expect(candlestick).toMatchObject({
      upColor: "#EF4444",
      downColor: "#16A34A",
      isShow: false,
    });

    cases.forEach(({ plugin }) => {
      plugin.getResolvedFields().forEach((field) => {
        expect(field.label, field.key).toBeTruthy();
        field.options?.forEach((option) => {
          expect(option.label, `${field.key}:${option.value}`).toBeTruthy();
        });
      });
    });
  });
});

describe("新增图表数据解析", () => {
  it("散点支持文本、气泡大小与系列，以及 JSON", () => {
    expect(parseScatterPoints("-10,72\n5,50,20,改造\n0,58,30")).toEqual([
      { x: -10, y: 72 },
      { x: 5, y: 50, size: 20, series: "改造" },
      { x: 0, y: 58, size: 30 },
    ]);
    expect(
      parseScatterPoints('[{"x":1,"y":2,"size":8,"series":"A"},[3,4]]')
    ).toEqual([
      { x: 1, y: 2, size: 8, series: "A" },
      { x: 3, y: 4 },
    ]);
    expect(
      parseScatterPoints("[[1, 2], [3, 4, 10, \"B\"]]")
    ).toEqual([
      { x: 1, y: 2 },
      { x: 3, y: 4, size: 10, series: "B" },
    ]);
  });

  it("名称-数值数据支持文本与 JSON", () => {
    expect(parseNamedValues("1#站|86\n2#站,72")).toEqual([
      { name: "1#站", value: 86 },
      { name: "2#站", value: 72 },
    ]);
    expect(parseNamedValues('[{"name":"A","value":1},{"name":"B","value":"2"}]'))
      .toEqual([
        { name: "A", value: 1 },
        { name: "B", value: 2 },
      ]);
    expect(parseNamedValues({ A: 3, B: "4" })).toEqual([
      { name: "A", value: 3 },
      { name: "B", value: 4 },
    ]);
  });

  it("层级数据支持路径文本与 JSON 树", () => {
    const tree = parseHierarchy(
      "供暖/一次网|260\n供暖/二次网|180\n照明|110"
    );
    expect(tree).toEqual([
      {
        name: "供暖",
        children: [
          { name: "一次网", value: 260 },
          { name: "二次网", value: 180 },
        ],
      },
      { name: "照明", value: 110 },
    ]);
    expect(
      parseHierarchy('[{"name":"A","children":[{"name":"B","value":5}]}]')
    ).toEqual([{ name: "A", children: [{ name: "B", value: 5 }] }]);
  });

  it("矩阵兼容文本行与 JSON 二维数组", () => {
    expect(parseMatrix("1|2|3\n4,5,6")).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    expect(parseMatrix("[[1,2],[3,4]]")).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it("桑基图从连线推导节点并过滤非法连线", () => {
    const data = parseSankey("热源|一次网|120\n一次网|1#站|70\n断线|无效");
    expect(data).toEqual({
      nodes: [{ name: "热源" }, { name: "一次网" }, { name: "1#站" }],
      links: [
        { source: "热源", target: "一次网", value: 120 },
        { source: "一次网", target: "1#站", value: 70 },
      ],
    });
    expect(parseSankey('[{"source":"A","target":"B","value":2}]').nodes)
      .toEqual([{ name: "A" }, { name: "B" }]);
  });

  it("K 线解析日期与开收低高，非法行跳过", () => {
    expect(parseOhlc("12-01,62,66,60,68\n错误行\n12-02|66|63|61|69")).toEqual({
      dates: ["12-01", "12-02"],
      values: [
        [62, 66, 60, 68],
        [66, 63, 61, 69],
      ],
    });
    expect(parseOhlc('[["12-01",1,2,0.5,3]]').values).toEqual([[1, 2, 0.5, 3]]);
  });

  it("主题河流按分类顺序展开为 [时间, 值, 分类]", () => {
    const data = parseThemeRiver("供暖|制冷", "2026-12-01|82|46\n2026-12-02|78");
    expect(data.times).toEqual(["2026-12-01", "2026-12-02"]);
    expect(data.categories).toEqual(["供暖", "制冷"]);
    expect(data.data).toEqual([
      ["2026-12-01", 82, "供暖"],
      ["2026-12-01", 46, "制冷"],
      ["2026-12-02", 78, "供暖"],
    ]);
  });
});

describe("新增图表 ECharts 选项生成", () => {
  it("散点图按系列分组并支持气泡大小", () => {
    const option = buildScatterOption({
      title: "散点",
      points: "1,2,10\n3,4,20,B\n5,6,30,B",
      symbolSize: 12,
      xAxisName: "X",
      yAxisName: "Y",
    }) as LooseObject;
    const series = option.series as LooseObject[];
    expect(series).toHaveLength(2);
    expect(series[1]).toMatchObject({ name: "B", type: "scatter" });
    expect(series[1].data).toEqual([
      { value: [3, 4], symbolSize: 20 },
      { value: [5, 6], symbolSize: 30 },
    ]);
    expect((option.legend as LooseObject).show).toBe(true);
  });

  it("象形柱图映射图形、单位与柱体数据", () => {
    const option = buildPictorialBarOption({
      title: "柱",
      items: "A|10\nB|20",
      symbol: "roundRect",
      symbolSize: 16,
      itemColor: "#123456",
      unit: "℃",
      isShow: true,
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series).toMatchObject({
      type: "pictorialBar",
      symbol: "roundRect",
      symbolBoundingData: 20,
      itemStyle: { color: "#123456" },
    });
    expect(series.data).toEqual([{ value: 10 }, { value: 20 }]);
    expect(series.label).toMatchObject({ show: true, formatter: "{c}℃" });
  });

  it("象形柱图形选项的值为 ECharts 符号名，默认值与选项一致", () => {
    const field = new PictorialBarChartPlugin()
      .getResolvedFields()
      .find((item) => item.key === "symbol");
    expect(field).toBeTruthy();
    expect(field?.defaultValue).toBe("circle");
    expect(field?.options?.map((option) => option.value)).toEqual([
      "circle",
      "rect",
      "roundRect",
      "triangle",
      "diamond",
      "pin",
      "arrow",
    ]);
    expect(field?.options?.[0]).toMatchObject({
      value: "circle",
      label: translate("chart.symbol.circle"),
    });
  });

  it("主题河流生成时间轴与单系列数据", () => {
    const option = buildThemeRiverOption({
      title: "河流",
      categories: "A|B",
      rows: "2026-12-01|1|2\n2026-12-02|3|4",
      lengendIsShow: true,
    }) as LooseObject;
    expect((option.series as LooseObject[])[0]).toMatchObject({
      type: "themeRiver",
    });
    expect((option.singleAxis as LooseObject).type).toBe("time");
    expect((option.series as LooseObject[])[0].data).toHaveLength(4);
  });

  it("热力图生成矩阵数据与 visualMap 色带", () => {
    const option = buildHeatmapOption({
      title: "热力",
      xLabels: "x1|x2",
      yLabels: "y1|y2",
      matrix: "1,2\n3,4",
      showVisualMap: true,
      lowColor: "#000000",
      highColor: "#ffffff",
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series.type).toBe("heatmap");
    expect(series.data).toEqual([
      [0, 0, 1],
      [1, 0, 2],
      [0, 1, 3],
      [1, 1, 4],
    ]);
    expect(option.visualMap).toMatchObject({
      min: 1,
      max: 4,
      inRange: { color: ["#000000", "#ffffff"] },
    });
    const hidden = buildHeatmapOption({
      matrix: "1",
      xLabels: "x",
      yLabels: "y",
      showVisualMap: false,
    }) as LooseObject;
    expect(hidden.visualMap).toBeUndefined();
  });

  it("矩形树图与旭日图共享层级数据并各自成类型", () => {
    const data = "供暖/一次网|260\n供暖/二次网|180";
    const treemap = buildTreemapOption({ title: "树图", data }) as LooseObject;
    expect((treemap.series as LooseObject[])[0]).toMatchObject({
      type: "treemap",
      data: [
        {
          name: "供暖",
          children: [
            { name: "一次网", value: 260 },
            { name: "二次网", value: 180 },
          ],
        },
      ],
    });
    const sunburst = buildSunburstOption({
      title: "旭日",
      data,
      labelColor: "#ffffff",
    }) as LooseObject;
    const series = (sunburst.series as LooseObject[])[0];
    expect(series.type).toBe("sunburst");
    expect(series.radius).toEqual(["15%", "82%"]);
  });

  it("桑基图无连线时退化为空系列，有连线时生成节点与连线", () => {
    expect(
      (buildSankeyOption({ title: "空", links: "" }) as LooseObject).series
    ).toEqual([]);
    const option = buildSankeyOption({
      title: "能流",
      links: "A|B|10\nB|C|6",
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series).toMatchObject({ type: "sankey" });
    expect(series.data).toEqual([{ name: "A" }, { name: "B" }, { name: "C" }]);
    expect(series.links).toHaveLength(2);
  });

  it("K 线图默认红涨绿跌并映射 OHLC 顺序", () => {
    const option = buildCandlestickOption({
      title: "K线",
      data: "12-01,62,66,60,68",
      upColor: "#EF4444",
      downColor: "#16A34A",
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series).toMatchObject({
      type: "candlestick",
      data: [[62, 66, 60, 68]],
      itemStyle: {
        color: "#EF4444",
        color0: "#16A34A",
        borderColor: "#EF4444",
        borderColor0: "#16A34A",
      },
    });
    expect((option.xAxis as LooseObject).data).toEqual(["12-01"]);
  });
});
