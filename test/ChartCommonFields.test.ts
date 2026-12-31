import { describe, expect, it } from "vitest";
import {
  chartAxisFields,
  chartDataItemStyleFields,
  chartLabelFields,
  chartLegendField,
  chartTitleOptions,
  chartTitleFields,
  chartTooltipFields,
} from "/@/plugins/chart/commonFields";

describe("chart common fields", () => {
  it("按配置生成图表标题字段", () => {
    expect(chartTitleFields("柱状图").map((field) => field.key)).toEqual([
      "title",
      "titleColor",
      "titleDirection",
      "showTitle",
    ]);
    const configured = chartTitleFields("条形图", {
      label: "标题",
      colorDefault: "red",
      directionDefault: "chart.position.center",
    });
    expect(configured.map((field) => field.key)).toEqual([
      "title",
      "titleColor",
      "titleDirection",
      "showTitle",
    ]);
    expect(configured[0]).toMatchObject({
      key: "title",
      label: "标题",
      type: "textInput",
      defaultValue: "条形图",
    });
    expect(configured[1]).toMatchObject({
      key: "titleColor",
      defaultValue: "red",
    });
    expect(configured[2]).toMatchObject({
      key: "titleDirection",
      defaultValue: "chart.position.center",
    });
    expect(configured[3]).toMatchObject({
      key: "showTitle",
      defaultValue: true,
    });
  });

  it("生成统一的图表标题 ECharts 配置", () => {
    expect(
      chartTitleOptions({
        title: "标题",
        titleColor: "#ff0000",
        titleDirection: "chart.position.right",
        showTitle: false,
      })
    ).toEqual({
      show: false,
      text: "标题",
      left: "right",
      textStyle: {
        color: "#ff0000",
      },
    });
    expect(
      chartTitleOptions({ title: "标题" })
    ).toMatchObject({
      show: true,
      text: "标题",
      left: "center",
    });
  });

  it("生成统一的数据项颜色、字体颜色、大小与字体字段", () => {
    const fields = chartDataItemStyleFields();
    expect(fields.map((field) => field.key)).toEqual([
      "itemColor",
      "itemFontColor",
      "itemFontSize",
      "itemFontFamily",
    ]);
    expect(fields[0]).toMatchObject({
      key: "itemColor",
      type: "colorInput",
      defaultValue: "#386db3",
    });
    expect(fields[1]).toMatchObject({
      key: "itemFontColor",
      type: "colorInput",
      defaultValue: "black",
    });
    expect(fields[2]).toMatchObject({
      key: "itemFontSize",
      type: "numberInput",
      defaultValue: 12,
    });
    expect(
      chartDataItemStyleFields({ showColor: false }).map((field) => field.key)
    ).toEqual(["itemFontColor", "itemFontSize", "itemFontFamily"]);
  });

  it("生成 X / Y 坐标轴显示与样式字段", () => {
    expect(chartAxisFields().map((field) => field.key)).toEqual([
      "xAxisShow",
      "xAxisColor",
      "xAxisFontColor",
      "xAxisBound",
      "yAxisShow",
      "yAxisColor",
      "yAxisFontColor",
      "yAxisBound",
    ]);
    expect(chartAxisFields().map((field) => field.defaultValue)).toEqual([
      true,
      "black",
      "black",
      true,
      true,
      "black",
      "black",
      true,
    ]);
    expect(chartAxisFields({ bound: false }).map((field) => field.key)).toEqual(
      [
        "xAxisShow",
        "xAxisColor",
        "xAxisFontColor",
        "yAxisShow",
        "yAxisColor",
        "yAxisFontColor",
      ]
    );
  });

  it("生成统一的数据项字段，并允许图表自定义类型", () => {
    const field = chartLegendField({ type: "pie", dataKey: "lengendsData" });
    expect(field.key).toBe("lengendsData");
    expect(field.defaultValue).toMatchObject({
      value: [undefined],
      lengendList: [
        {
          type: "pie",
          dataKey: "lengendsData",
        },
      ],
      saveDataArr: [[]],
    });
  });

  it("提取提示框与标签公共字段", () => {
    expect(chartTooltipFields().map((field) => field.key)).toEqual([
      "tooltipShow",
      "tooltipBackgroundColor",
      "tooltipColor",
    ]);
    expect(
      chartLabelFields({ showLineColor: true }).map((field) => field.key)
    ).toEqual([
      "isShow",
      "labelColor",
      "labelLineColor",
      "labelBackgroundColor",
    ]);
    // 标签颜色由数据项字体颜色统一控制时，不再输出独立的 labelColor
    expect(
      chartLabelFields({ showLineColor: true, showColor: false }).map(
        (field) => field.key
      )
    ).toEqual(["isShow", "labelLineColor", "labelBackgroundColor"]);
  });
});
