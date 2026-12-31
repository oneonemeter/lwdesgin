import { describe, expect, it } from "vitest";
import { createComponentValues } from "/@/components/attrs/schema/values";
import { translate } from "/@/utils/translate";
import { Piechart } from "/@/plugins/chart/pie";
import { Radarchart } from "/@/plugins/chart/radar";
import { Funnelplotchart } from "/@/plugins/chart/funnelplot";
import { Barchart } from "/@/plugins/chart/bar";
import { Linechart } from "/@/plugins/chart/line";
import {
  parseNamedValues,
  parseSeriesRows,
} from "/@/plugins/chart/chartData";
import {
  buildBarOption,
  buildFunnelOption,
  buildLineOption,
  buildPieOption,
  buildRadarOption,
} from "/@/plugins/chart/chartOptions";

describe("经典图表插件声明", () => {
  const cases = [
    {
      plugin: new Piechart(),
      id: "shape-pie",
      path: "items",
      defaultMarker: "供暖|34",
    },
    {
      plugin: new Radarchart(),
      id: "shape-radar",
      path: "items",
      defaultMarker: "供暖能力|86",
    },
    {
      plugin: new Funnelplotchart(),
      id: "shape-funnelplot",
      path: "items",
      defaultMarker: "热源输送|86",
    },
    {
      plugin: new Barchart(),
      id: "shape-bar",
      path: "items",
      defaultMarker: "供暖|82",
    },
    {
      plugin: new Linechart(),
      id: "shape-line",
      path: "rows",
      defaultMarker: "08:00|412|26",
    },
  ];

  it("按 chart 分组注册并使用新的文本数据字段", () => {
    cases.forEach(({ plugin, id, path, defaultMarker }) => {
      expect(plugin.id).toBe(id);
      expect(plugin.group).toBe(translate("plugins.chart"));
      expect(plugin.icon).toBeTruthy();
      expect(plugin.runtime).toMatchObject({
        valuePath: [path],
        valueType: "any",
      });
      const values = createComponentValues(plugin.getResolvedFields());
      expect(String(values[path])).toContain(defaultMarker);
      expect(plugin.getResolvedFields().some((field) => field.key === "lengendsData")).toBe(
        false
      );
      plugin.getResolvedFields().forEach((field) => {
        expect(field.label, field.key).toBeTruthy();
        field.options?.forEach((option) => {
          expect(option.label, `${field.key}:${option.value}`).toBeTruthy();
        });
      });
    });
  });

  it("折线图默认值包含系列名与时间行，不再使用 xAxisData", () => {
    const plugin = new Linechart();
    const values = createComponentValues(plugin.getResolvedFields());
    expect(String(values.categories)).toContain("负荷 (kW)");
    expect(String(values.rows).split("\n")).toHaveLength(8);
    expect(plugin.getResolvedFields().some((field) => field.key === "xAxisData")).toBe(
      false
    );
  });
});

describe("经典图表数据解析", () => {
  it("名称-数值支持可选的第三列颜色", () => {
    expect(parseNamedValues("供暖|82|#2dd4bf\n制冷,46")).toEqual([
      { name: "供暖", value: 82, color: "#2dd4bf" },
      { name: "制冷", value: 46 },
    ]);
    expect(
      parseNamedValues('[{"name":"A","value":1,"color":"#f00"},["B",2,"red"]]')
    ).toEqual([
      { name: "A", value: 1, color: "#f00" },
      { name: "B", value: 2, color: "red" },
    ]);
  });

  it("多系列时序数据按系列名与时间行展开，缺失值补 null", () => {
    expect(parseSeriesRows("A|B", "08:00|1|2\n09:00|3\n10:00|4|5")).toEqual({
      xLabels: ["08:00", "09:00", "10:00"],
      series: [
        { name: "A", values: [1, 3, 4] },
        { name: "B", values: [2, null, 5] },
      ],
    });
    expect(parseSeriesRows("", '[["08:00",1],["09:00",2]]')).toEqual({
      xLabels: ["08:00", "09:00"],
      series: [{ name: "S1", values: [1, 2] }],
    });
  });
});

describe("经典图表 ECharts 选项生成", () => {
  it("饼图使用数据项颜色、标签格式与图例位置", () => {
    const option = buildPieOption({
      title: "能耗",
      items: "供暖|34|#fbbf24\n动力|26",
      unit: "台",
      lengendDataType: "chart.dataDisplay.data",
      lengendIsShow: true,
      lengendDirection: "chart.position.right",
      isShow: true,
      ringAttrs: 28,
      size: 48,
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series.type).toBe("pie");
    expect(series.radius).toEqual([28, "48%"]);
    expect(series.data).toEqual([
      { name: "供暖", value: 34, itemStyle: { color: "#fbbf24" } },
      { name: "动力", value: 26, itemStyle: { color: "#57C181" } },
    ]);
    expect(series.label.formatter).toBe("{b} : {c} 台");
    expect(option.legend).toMatchObject({ show: true, left: "right" });
  });

  it("雷达图按指标生成刻度与单系列数值", () => {
    const option = buildRadarOption({
      title: "评估",
      items: "供暖能力|86\n能效水平|72",
      maxValue: 100,
      areaColor: "#386db3",
    }) as LooseObject;
    expect(option.radar).toMatchObject({
      indicator: [
        { name: "供暖能力", max: 100 },
        { name: "能效水平", max: 100 },
      ],
    });
    const series = (option.series as LooseObject[])[0];
    expect(series).toMatchObject({
      type: "radar",
      areaStyle: { color: "#386db3" },
      data: [{ name: "评估", value: [86, 72] }],
    });
  });

  it("漏斗图自动取最大值作为漏斗量程", () => {
    const option = buildFunnelOption({
      title: "转化",
      items: "访问|60\n下单|30",
      showDataType: "chart.dataDisplay.percent",
      lengendIsShow: false,
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series.type).toBe("funnel");
    expect(series.max).toBe(60);
    expect(series.data).toEqual([
      { name: "访问", value: 60, itemStyle: { color: "#386db3" } },
      { name: "下单", value: 30, itemStyle: { color: "#57C181" } },
    ]);
    expect(option.legend.show).toBe(false);
    const formatter = option.tooltip.formatter as (params: LooseObject) => string;
    expect(formatter({ name: "访问", percent: 66 })).toBe("访问 : 66 %");
  });

  it("柱状图支持横向方向、数据项颜色与准线", () => {
    const option = buildBarOption({
      title: "分项",
      items: "供暖|82|#111111\n制冷|46",
      direction: "chart.direction.left",
      maxValue: 100,
      markLineShow: true,
      markLineValue: 50,
      markLineColor: "#ff0000",
      isShow: true,
      showBackground: false,
    }) as LooseObject;
    expect(option.xAxis).toMatchObject({ type: "value", max: 100 });
    expect(option.yAxis).toMatchObject({ type: "category", data: ["供暖", "制冷"] });
    const series = (option.series as LooseObject[])[0];
    expect(series.type).toBe("bar");
    expect(series.showBackground).toBe(false);
    expect(series.data).toEqual([
      {
        name: "供暖",
        value: 82,
        itemStyle: { color: "#111111" },
        label: expect.objectContaining({ color: "black" }),
      },
      {
        name: "制冷",
        value: 46,
        itemStyle: { color: "#57C181" },
        label: expect.objectContaining({ color: "black" }),
      },
    ]);
    expect(series.markLine).toMatchObject({
      lineStyle: { color: "#ff0000" },
      data: [{ xAxis: 50 }],
    });
  });

  it("雷达图提供字体颜色、字号、字体字段并作用于指标文字", () => {
    const fieldKeys = new Radarchart()
      .getResolvedFields()
      .map((field) => field.key);
    ["itemFontColor", "itemFontSize", "itemFontFamily", "areaColor"].forEach((key) => {
      expect(fieldKeys).toContain(key);
    });
    expect(fieldKeys).not.toContain("labelColor");
    const option = buildRadarOption({
      title: "评估",
      items: "供暖能力|86\n能效水平|72",
      itemFontColor: "#ff0000",
      itemFontSize: 18,
      itemFontFamily: "form.textbox.font.simhei",
      areaColor: "#386db3",
    }) as LooseObject;
    expect((option.radar as LooseObject).axisName).toMatchObject({
      color: "#ff0000",
      fontSize: 18,
    });
  });

  it("饼图、漏斗图应用数据项颜色与字体样式", () => {
    const pieKeys = new Piechart()
      .getResolvedFields()
      .map((field) => field.key);
    ["itemColor", "itemFontColor", "itemFontSize", "itemFontFamily"].forEach((key) => {
      expect(pieKeys).toContain(key);
    });
    expect(pieKeys).not.toContain("labelColor");

    const pie = buildPieOption({
      title: "能耗",
      items: "供暖|34\n动力|26",
      itemColor: "#aa0000",
      itemFontColor: "#00aa00",
      itemFontSize: 16,
      isShow: true,
      lengendIsShow: true,
    }) as LooseObject;
    const pieSeries = (pie.series as LooseObject[])[0];
    expect(pieSeries.data).toEqual([
      { name: "供暖", value: 34, itemStyle: { color: "#aa0000" } },
      { name: "动力", value: 26, itemStyle: { color: "#57C181" } },
    ]);
    expect(pieSeries.label).toMatchObject({ color: "#00aa00", fontSize: 16 });
    expect((pie.legend as LooseObject).textStyle).toMatchObject({
      color: "#00aa00",
      fontSize: 16,
    });

    const funnelKeys = new Funnelplotchart()
      .getResolvedFields()
      .map((field) => field.key);
    ["itemColor", "itemFontColor", "itemFontSize", "itemFontFamily"].forEach((key) => {
      expect(funnelKeys).toContain(key);
    });
    expect(funnelKeys).not.toContain("labelColor");

    const funnel = buildFunnelOption({
      title: "转化",
      items: "访问|60\n下单|30",
      itemColor: "#bb0000",
      itemFontColor: "#00bb00",
      itemFontSize: 15,
      isShow: true,
    }) as LooseObject;
    const funnelSeries = (funnel.series as LooseObject[])[0];
    expect(funnelSeries.data).toEqual([
      { name: "访问", value: 60, itemStyle: { color: "#bb0000" } },
      { name: "下单", value: 30, itemStyle: { color: "#57C181" } },
    ]);
    expect(funnelSeries.label).toMatchObject({
      show: true,
      color: "#00bb00",
      fontSize: 15,
    });
  });

  it("柱状图区分数据项颜色与字体颜色，并应用字号与 X/Y 轴配置", () => {
    const option = buildBarOption({
      title: "分项",
      items: "供暖|82\n制冷|46",
      direction: "chart.direction.top",
      itemColor: "#aa0000",
      itemFontColor: "#00aa00",
      itemFontSize: 16,
      xAxisColor: "#111111",
      yAxisColor: "#222222",
      yAxisFontColor: "#333333",
      maxValue: 100,
      isShow: true,
    }) as LooseObject;
    const series = (option.series as LooseObject[])[0];
    expect(series.data).toEqual([
      expect.objectContaining({
        value: 82,
        itemStyle: { color: "#aa0000" },
        label: expect.objectContaining({ color: "#00aa00", fontSize: 16 }),
      }),
      expect.objectContaining({
        value: 46,
        itemStyle: { color: "#57C181" },
        label: expect.objectContaining({ color: "#00aa00", fontSize: 16 }),
      }),
    ]);
    expect(option.xAxis).toMatchObject({
      axisLine: { lineStyle: { color: "#111111" } },
      axisLabel: expect.objectContaining({ color: "#00aa00", fontSize: 16 }),
    });
    expect(option.yAxis).toMatchObject({
      axisLine: { lineStyle: { color: "#222222" } },
      axisLabel: expect.objectContaining({ color: "#333333", fontSize: 16 }),
    });
  });

  it("折线图应用数据项颜色、字体颜色与 X/Y 轴显示配置", () => {
    const option = buildLineOption({
      title: "趋势",
      categories: "负荷|流量",
      rows: "08:00|1|2\n09:00|3|4",
      itemColor: "#aa0000",
      itemFontColor: "#00aa00",
      itemFontSize: 15,
      xAxisShow: false,
      xAxisColor: "#111111",
      xAxisFontColor: "#222222",
      xAxisBound: false,
      yAxisShow: false,
      yAxisColor: "#333333",
      yAxisFontColor: "#444444",
      lengendIsShow: true,
    }) as LooseObject;
    const series = option.series as LooseObject[];
    expect(series[0].lineStyle).toMatchObject({ color: "#aa0000" });
    expect(series[1].lineStyle).toMatchObject({ color: "#57C181" });
    expect((option.legend as LooseObject).textStyle).toMatchObject({
      color: "#00aa00",
      fontSize: 15,
    });
    expect(option.xAxis).toMatchObject({
      show: false,
      boundaryGap: false,
      axisLine: { lineStyle: { color: "#111111" } },
      axisLabel: expect.objectContaining({ color: "#222222", fontSize: 15 }),
    });
    expect(option.yAxis).toMatchObject({
      show: false,
      axisLine: { lineStyle: { color: "#333333" } },
      axisLabel: expect.objectContaining({ color: "#444444", fontSize: 15 }),
    });
  });

  it("折线图生成多系列、面积填充与时间轴", () => {
    const option = buildLineOption({
      title: "趋势",
      categories: "负荷|流量",
      rows: "08:00|1|2\n09:00|3|4",
      areaIsShow: true,
      areaColor: "rgba(1,2,3,0.2)",
      lengendIsShow: true,
      xAxisBound: false,
    }) as LooseObject;
    expect((option.xAxis as LooseObject).data).toEqual(["08:00", "09:00"]);
    expect((option.legend as LooseObject)).toMatchObject({
      show: true,
      data: ["负荷", "流量"],
    });
    const series = option.series as LooseObject[];
    expect(series).toHaveLength(2);
    expect(series[0]).toMatchObject({
      name: "负荷",
      type: "line",
      itemStyle: { color: "#386db3" },
      data: [1, 3],
    });
    expect(series[1]).toMatchObject({
      name: "流量",
      type: "line",
      itemStyle: { color: "#57C181" },
      data: [2, 4],
    });
    expect(series[0].areaStyle).toBeTruthy();
  });
});
