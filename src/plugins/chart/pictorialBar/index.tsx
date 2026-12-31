import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  number,
  select,
  textArea,
} from "/@/components/attrs/schema";
import {
  chartLabelFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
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
    ...chartLabelFields(),
    chartUnitField(),
    textArea(
      "items",
      translate("chart.field.items"),
      translate("chart.pictorialBar.defaultItems"),
      { description: translate("chart.field.itemsDesc") }
    ),
    select("symbol", translate("chart.field.symbol"), "circle", [
      "chart.symbol.circle",
      "chart.symbol.rect",
      "chart.symbol.roundRect",
      "chart.symbol.triangle",
      "chart.symbol.diamond",
      "chart.symbol.pin",
      "chart.symbol.arrow",
    ]),
    number("symbolSize", translate("chart.field.symbolSize"), 18, {
      min: 4,
      max: 80,
    }),
    color("itemColor", translate("chart.field.itemColor"), "#386db3"),
  ];

  render({ values }) {
    return <PictorialBarChart values={values as LooseObject} />;
  }
}

export { PictorialBarChartPlugin };
export default PictorialBarChartPlugin;
