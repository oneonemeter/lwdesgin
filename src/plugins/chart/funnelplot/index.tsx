import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import type { chanDataInterface, valuesInterface } from "/@/interface";
import { saveLengendData } from "/@/utils/saveLengendData";
import { select } from "/@/components/attrs/schema";
import {
  chartLegendDisplayFields,
  chartLegendField,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
} from "../commonFields";
import { Funnelplot } from "./funnelplot";
import funnelplotIcon from "./funnelplot.svg";

/** Funnelplotchart：组态相关类 */
class Funnelplotchart extends CommonComponentPlugin<valuesInterface> {
  id = "shape-funnelplot";
  name = translate("chart.funnelplot");
  group = translate("plugins.chart");
  icon = funnelplotIcon;
  size = { width: 325, height: 280 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["lengendsData", "value"],
    valueType: "any" as const,
  };
  fields = [
    ...chartTitleFields(translate("chart.funnelplot"), {
      maxLength: 13,
      colorDefault: "blue",
    }),
    ...chartLegendDisplayFields({
      label: translate("chart.field.blocksVisible"),
      showDefault: false,
      showColor: false,
    }),
    ...chartTooltipFields(),
    select("showDataType", translate("chart.field.labelContent"), "chart.dataDisplay.data", [
      "chart.dataDisplay.data",
      "chart.dataDisplay.percent",
    ]),
    chartUnitField(translate("chart.unit.count")),
    chartLegendField({ type: "funnel", dataKey: "data" }),
  ];

  render({ node, values }) {
    saveLengendData(node.id, "lengendsData");
    const config: chanDataInterface = {
      values,
      cellId: node.id,
    };
    return <Funnelplot changeData={config} />;
  }
}

export { Funnelplotchart };
