import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import type { chanDataInterface, valuesInterface } from "/@/interface";
import { saveLengendData } from "/@/utils/saveLengendData";
import { number, select, toggle } from "/@/components/attrs/schema";
import {
  chartLabelFields,
  chartLegendDisplayFields,
  chartLegendField,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
} from "../commonFields";
import { Pie } from "./pie";
import pieIcon from "./pie.svg";

/** Piechart：组态相关类 */
class Piechart extends CommonComponentPlugin<valuesInterface> {
  id = "shape-pie";
  name = translate("chart.pie");
  group = translate("plugins.chart");
  icon = pieIcon;
  size = { width: 280, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["lengendsData", "value"],
    valueType: "any" as const,
  };
  fields = [
    ...chartTitleFields(translate("chart.type.pie")),
    ...chartLegendDisplayFields(),
    select("lengendDirection", translate("chart.field.legendPosition"), "chart.position.right", [
      "chart.position.left",
      "chart.position.center",
      "chart.position.right",
    ]),
    select("lengendDataType", translate("chart.field.labelContent"), "chart.dataDisplay.item", [
      "chart.dataDisplay.item",
      "chart.dataDisplay.data",
      "chart.dataDisplay.percent",
    ]),
    ...chartLabelFields({ showLineColor: true }),
    ...chartTooltipFields(),
    select("showDataType", translate("chart.field.tooltipContent"), "chart.dataDisplay.data", [
      "chart.dataDisplay.data",
      "chart.dataDisplay.percent",
    ]),
    chartUnitField(),
    number("ringAttrs", translate("chart.pie.ringGap"), 0, { max: 100, min: 0 }),
    number("size", translate("chart.pie.size"), 50, { max: 100, min: 0 }),
    number("xPosition", translate("chart.pie.xPosition"), 50, { max: 100, min: 0 }),
    number("yPosition", translate("chart.pie.yPosition"), 50, { max: 100, min: 0 }),
    toggle("nandingerShow", translate("chart.pie.nightingale"), false),
    chartLegendField({ type: "pie", dataKey: "lengendsData" }),
  ];

  render({ node, values }) {
    saveLengendData(node.id, "lengendsData");
    const config: chanDataInterface = {
      values,
      cellId: node.id,
    };
    return <Pie changeData={config} />;
  }
}

export { Piechart };
