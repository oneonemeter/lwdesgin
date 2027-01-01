import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { select, textArea } from "/@/components/attrs/schema";
import {
  chartDataItemStyleFields,
  chartLabelFields,
  chartLegendDisplayFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
  namedColorItems,
} from "../commonFields";
import { Funnelplot } from "./funnelplot";
import funnelplotIcon from "./funnelplot.svg";

/** Funnelplotchart：组态相关类 */
class Funnelplotchart extends CommonComponentPlugin {
  id = "shape-funnelplot";
  name = translate("chart.funnelplot");
  group = translate("plugins.chart");
  icon = funnelplotIcon;
  size = { width: 325, height: 280 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["items"],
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
    ...chartDataItemStyleFields({
      fontColorDefault: "#ffffff",
      resolveItems: namedColorItems,
    }),
    ...chartLabelFields({ showColor: false }),
    select("showDataType", translate("chart.field.labelContent"), "chart.dataDisplay.data", [
      "chart.dataDisplay.data",
      "chart.dataDisplay.percent",
    ]),
    chartUnitField(translate("chart.unit.count")),
    textArea(
      "items",
      translate("chart.field.items"),
      translate("chart.funnelplot.defaultItems"),
      { description: translate("chart.field.itemsDesc") }
    ),
  ];

  render({ values }) {
    return <Funnelplot values={values as LooseObject} />;
  }
}

export { Funnelplotchart };
