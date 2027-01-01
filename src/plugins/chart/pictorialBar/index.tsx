import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { number, select, textArea } from "/@/components/attrs/schema";
import {
  chartAxisFields,
  chartDataItemStyleFields,
  chartLabelFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
  namedColorItems,
} from "../commonFields";
import PictorialBarChart from "./PictorialBarChart";
import icon from "./pictorialBar.svg";

/** pictorialBar 图表插件 */
class PictorialBarChartPlugin extends CommonComponentPlugin {
  id = "shape-pictorial-bar";
  name = translate("chart.pictorialBar");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 360, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["items"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.pictorialBar")),
    ...chartTooltipFields(),
    ...chartLabelFields().filter((field) => field.key !== "labelColor"),
    ...chartDataItemStyleFields({
      colorDefault: "#386db3",
      resolveItems: namedColorItems,
    }),
    ...chartAxisFields(),
    chartUnitField(),
    select("symbol", translate("chart.field.symbol"), "circle", [
      { value: "circle", labelKey: "chart.symbol.circle" },
      { value: "rect", labelKey: "chart.symbol.rect" },
      { value: "roundRect", labelKey: "chart.symbol.roundRect" },
      { value: "triangle", labelKey: "chart.symbol.triangle" },
      { value: "diamond", labelKey: "chart.symbol.diamond" },
      { value: "pin", labelKey: "chart.symbol.pin" },
      { value: "arrow", labelKey: "chart.symbol.arrow" },
    ]),
    number("symbolSize", translate("chart.field.symbolSize"), 18, {
      min: 4,
      max: 80,
    }),
    textArea(
      "items",
      translate("chart.field.items"),
      translate("chart.pictorialBar.defaultItems"),
      { description: translate("chart.field.itemsDesc") }
    ),
  ];

  render({ values }) {
    return <PictorialBarChart values={values as LooseObject} />;
  }
}

export { PictorialBarChartPlugin };
export default PictorialBarChartPlugin;
