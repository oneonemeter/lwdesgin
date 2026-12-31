import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import type { chanDataInterface, valuesInterface } from "/@/interface";
import { saveLengendData } from "/@/utils/saveLengendData";
import {
  color,
  number,
  select,
  toggle,
  when,
} from "/@/components/attrs/schema";
import {
  chartLabelFields,
  chartDataItemStyleFields,
  chartLegendField,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
} from "../commonFields";
import { Bar } from "./bar";
import barIcon from "./bar.svg";

/** Barchart：组态相关类 */
class Barchart extends CommonComponentPlugin<valuesInterface> {
  id = "shape-bar";
  name = translate("chart.bar");
  group = translate("plugins.chart");
  icon = barIcon;
  size = { width: 410, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["lengendsData", "saveDataArr"],
    valueType: "any" as const,
  };
  fields = [
    ...chartTitleFields(translate("chart.type.bar")),
    ...chartDataItemStyleFields(),
    toggle("xAxisShow", translate("chart.field.xAxisShow"), true),
    color("xAxisColor", translate("chart.field.xAxisColor"), "black"),
    color("xAxisFontColor", translate("chart.field.xAxisText"), "black", {
      visibleWhen: when(
        (values) => String(values.direction ?? "chart.direction.top") === "chart.direction.left"
      ),
    }),
    toggle("xAxisBound", translate("chart.field.xAxisBound"), true),
    toggle("yAxisShow", translate("chart.field.yAxisShow"), true),
    color("yAxisColor", translate("chart.field.yAxisColor"), "black"),
    color("yAxisFontColor", translate("chart.field.yAxisText"), "black", {
      visibleWhen: when(
        (values) => String(values.direction ?? "chart.direction.top") !== "chart.direction.left"
      ),
    }),
    toggle("yAxisBound", translate("chart.field.yAxisBound"), true),
    select("direction", translate("chart.field.direction"), "chart.direction.top", [
      "chart.direction.left",
      "chart.direction.top",
    ]),
    toggle("markLineShow", translate("chart.field.markLineShow"), false),
    number("markLineValue", translate("chart.field.markLineValue"), 15, {
      max: 100000000000000000,
    }),
    color("markLineColor", translate("chart.field.markLineColor"), "#FF00FF"),
    ...chartLabelFields({ colorDefault: "white" }).filter(
      (field) => field.key !== "labelColor"
    ),
    ...chartTooltipFields(),
    chartUnitField(),
    toggle("showBackground", translate("chart.field.showBackground"), true),
    number("maxValue", translate("chart.field.maxValue"), 15, {
      max: 100000000000000000,
    }),
    chartLegendField({ type: "bar", dataKey: "lengendsData" }),
  ];

  render({ node, values }) {
    saveLengendData(node.id, "lengendsData");
    const config: chanDataInterface = {
      values,
      cellId: node.id,
    };
    return <Bar changeData={config} />;
  }
}

export { Barchart };
