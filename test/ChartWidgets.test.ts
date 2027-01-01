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
    expect(series.data).toEqual([
      { value: 10, itemStyle: { color: "#123456" } },
      { value: 20, itemStyle: { color: "#57C181" } },
    ]);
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
    // 热力图必须保留 visualMap 组件，关闭显示时只隐藏图例条
    expect(hidden.visualMap).toMatchObject({ show: false });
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
    expect(series.data).toEqual([
      { name: "A", itemStyle: { color: "#386db3" } },
      { name: "B", itemStyle: { color: "#57C181" } },
      { name: "C", itemStyle: { color: "#2CABE2" } },
    ]);
    expect(series.links).toHaveLength(2);
  });

  it("带坐标轴的新图表都提供 X/Y 轴与数据项样式字段", () => {
    const plugins = [
      new ScatterChartPlugin(),
      new PictorialBarChartPlugin(),
      new HeatmapChartPlugin(),
      new CandlestickChartPlugin(),
    ];
    const sharedKeys = [
      "xAxisShow",
      "xAxisColor",
      "xAxisFontColor",
      "yAxisShow",
      "yAxisColor",
      "yAxisFontColor",
      "itemFontColor",
      "itemFontSize",
      "itemFontFamily",
    ];
    plugins.forEach((plugin) => {
      const fieldKeys = plugin.getResolvedFields().map((field) => field.key);
      sharedKeys.forEach((key) => {
        expect(fieldKeys, `${plugin.id}:${key}`).toContain(key);
      });
      expect(fieldKeys, plugin.id).not.toContain("labelColor");
    });
    expect(
      new ScatterChartPlugin()
        .getResolvedFields()
        .map((field) => field.key)
    ).toContain("itemColor");
    expect(
      new PictorialBarChartPlugin()
        .getResolvedFields()
        .map((field) => field.key)
    ).toContain("itemColor");
    // 热力图依赖分类轴留白定位色块，不提供关闭留白的开关
    expect(
      new HeatmapChartPlugin()
        .getResolvedFields()
        .map((field) => field.key)
    ).not.toContain("xAxisBound");
    expect(
      new HeatmapChartPlugin()
        .getResolvedFields()
        .map((field) => field.key)
    ).not.toContain("yAxisBound");
  });

  it("主题河流、矩形树、旭日、桑基提供数据项颜色与字体样式字段并生效", () => {
    const plugins = [
      new ThemeRiverChartPlugin(),
      new TreemapChartPlugin(),
      new SunburstChartPlugin(),
      new SankeyChartPlugin(),
    ];
    plugins.forEach((plugin) => {
      const keys = plugin.getResolvedFields().map((field) => field.key);
      ["itemColor", "itemFontColor", "itemFontSize", "itemFontFamily"].forEach(
        (key) => {
          expect(keys, `${plugin.id}:${key}`).toContain(key);
        }
      );
      expect(keys, plugin.id).not.toContain("labelColor");
    });

    const river = buildThemeRiverOption({
      title: "河流",
      categories: "A|B",
      rows: "2024-01-01|3|4\n2024-01-02|5|6",
      itemColor: "#aa0000",
      itemFontColor: "#00aa00",
      itemFontSize: 15,
      lengendIsShow: true,
      isShow: true,
    }) as LooseObject;
    expect((river.series as LooseObject[])[0].label).toMatchObject({
      show: true,
      color: "#00aa00",
      fontSize: 15,
    });
    expect((river.legend as LooseObject).textStyle).toMatchObject({
      color: "#00aa00",
      fontSize: 15,
    });

    const treemap = buildTreemapOption({
      title: "树图",
      data: "供暖/一次网|260",
      itemColor: "#bb0000",
      itemFontColor: "#111111",
      itemFontSize: 16,
      isShow: true,
    }) as LooseObject;
    expect(treemap.color).toEqual(expect.arrayContaining(["#bb0000"]));
    expect((treemap.series as LooseObject[])[0].label).toMatchObject({
      show: true,
      color: "#111111",
      fontSize: 16,
    });

    const sunburst = buildSunburstOption({
      title: "旭日",
      data: "供暖/一次网|260",
      itemColor: "#cc0000",
      itemFontColor: "#222222",
      itemFontSize: 14,
      isShow: true,
    }) as LooseObject;
    expect(sunburst.color).toEqual(expect.arrayContaining(["#cc0000"]));
    expect((sunburst.series as LooseObject[])[0].label).toMatchObject({
      show: true,
      color: "#222222",
      fontSize: 14,
    });

    const sankey = buildSankeyOption({
      title: "能流",
      links: "A|B|10\nB|C|6",
      itemColor: "#dd0000",
      itemFontColor: "#333333",
      itemFontSize: 13,
      isShow: true,
    }) as LooseObject;
    expect(sankey.color).toEqual(expect.arrayContaining(["#dd0000"]));
    expect((sankey.series as LooseObject[])[0].label).toMatchObject({
      show: true,
      color: "#333333",
      fontSize: 13,
    });
  });

  it("热力图关闭留白时仍强制分类轴 boundaryGap 为 true，避免图形空白", () => {
    const option = buildHeatmapOption({
      title: "热力",
      xLabels: "A|B",
      yLabels: "C|D",
      matrix: "1,2\n3,4",
      xAxisBound: false,
      yAxisBound: false,
      xAxisShow: false,
      yAxisShow: false,
    }) as LooseObject;
    expect(option.xAxis).toMatchObject({ boundaryGap: true, show: false });
    expect(option.yAxis).toMatchObject({ boundaryGap: true, show: false });
    expect(((option.series as LooseObject[])[0].data as unknown[]).length).toBe(4);
  });

  it("坐标轴显示/颜色/文字颜色与数据项颜色、字体配置生效", () => {
    const scatter = buildScatterOption({
      title: "散点",
      points: "1,2,3,A\n4,5,6,B",
      itemColor: "#aa0000",
      itemFontColor: "#00bb00",
      itemFontSize: 16,
      xAxisShow: false,
      xAxisColor: "#112233",
      xAxisFontColor: "#445566",
      yAxisShow: false,
      yAxisColor: "#778899",
      yAxisFontColor: "#aabbcc",
      isShow: true,
    }) as LooseObject;
    expect(scatter.xAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#112233" } },
      axisLabel: expect.objectContaining({ color: "#445566", fontSize: 16 }),
    });
    expect(scatter.yAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#778899" } },
      axisLabel: expect.objectContaining({ color: "#aabbcc", fontSize: 16 }),
    });
    const scatterSeries = scatter.series as LooseObject[];
    expect(scatterSeries[0].itemStyle).toMatchObject({ color: "#aa0000" });
    expect(scatterSeries[0].label).toMatchObject({
      show: true,
      color: "#00bb00",
      fontSize: 16,
    });
    expect((scatter.legend as LooseObject).textStyle).toMatchObject({
      color: "#00bb00",
      fontSize: 16,
    });

    const pictorial = buildPictorialBarOption({
      title: "柱",
      items: "A|10\nB|20",
      itemColor: "#cc0000",
      itemFontColor: "#00dd00",
      itemFontSize: 14,
      xAxisShow: false,
      yAxisShow: false,
      xAxisColor: "#101010",
      yAxisColor: "#202020",
      xAxisFontColor: "#303030",
      yAxisFontColor: "#404040",
      isShow: true,
    }) as LooseObject;
    expect(pictorial.xAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#101010" } },
      axisLabel: expect.objectContaining({ color: "#303030", fontSize: 14 }),
    });
    expect(pictorial.yAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#202020" } },
      axisLabel: expect.objectContaining({ color: "#404040", fontSize: 14 }),
    });
    expect((pictorial.series as LooseObject[])[0]).toMatchObject({
      itemStyle: { color: "#cc0000" },
      label: { color: "#00dd00", fontSize: 14 },
    });

    const heatmap = buildHeatmapOption({
      title: "热力",
      xLabels: "A|B",
      yLabels: "C",
      matrix: "1,2",
      itemFontColor: "#0f0f0f",
      itemFontSize: 15,
      xAxisShow: false,
      yAxisShow: false,
      xAxisColor: "#515151",
      yAxisColor: "#616161",
      xAxisFontColor: "#717171",
      yAxisFontColor: "#818181",
      isShow: true,
    }) as LooseObject;
    expect(heatmap.xAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#515151" } },
      axisLabel: expect.objectContaining({ color: "#717171", fontSize: 15 }),
    });
    expect(heatmap.yAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#616161" } },
      axisLabel: expect.objectContaining({ color: "#818181", fontSize: 15 }),
    });
    expect((heatmap.series as LooseObject[])[0].label).toMatchObject({
      show: true,
      color: "#0f0f0f",
      fontSize: 15,
    });

    const candle = buildCandlestickOption({
      title: "K",
      data: "12-01,1,2,0.5,3",
      itemFontColor: "#121212",
      itemFontSize: 13,
      xAxisShow: false,
      yAxisShow: false,
      xAxisColor: "#313131",
      yAxisColor: "#414141",
      xAxisFontColor: "#515151",
      yAxisFontColor: "#616161",
      isShow: true,
    }) as LooseObject;
    expect(candle.xAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#313131" } },
      axisLabel: expect.objectContaining({ color: "#515151", fontSize: 13 }),
    });
    expect(candle.yAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#414141" } },
      axisLabel: expect.objectContaining({ color: "#616161", fontSize: 13 }),
    });
    expect((candle.series as LooseObject[])[0].label).toMatchObject({
      show: true,
      color: "#121212",
      fontSize: 13,
    });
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
