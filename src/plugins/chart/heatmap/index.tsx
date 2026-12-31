import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, text, textArea, toggle } from "/@/components/attrs/schema";
import {
  chartAxisFields,
  chartDataItemStyleFields,
  chartLabelFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
} from "../commonFields";
import HeatmapChart from "./HeatmapChart";
import icon from "./heatmap.svg";

/** heatmap 图表插件 */
class HeatmapChartPlugin extends CommonComponentPlugin {
  id = "shape-heatmap";
  name = translate("chart.heatmap");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 380, height: 280 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["matrix"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.heatmap")),
    ...chartTooltipFields(),
    ...chartLabelFields({ showDefault: false }).filter(
      (field) => field.key !== "labelColor"
    ),
    ...chartDataItemStyleFields({ showColor: false }),
    ...chartAxisFields({ bound: false }),
    chartUnitField(),
    text(
      "xLabels",
      translate("chart.field.xCategories"),
      translate("chart.heatmap.defaultX"),
      { maxLength: 300 }
    ),
    text(
      "yLabels",
      translate("chart.field.yCategories"),
      translate("chart.heatmap.defaultY"),
      { maxLength: 300 }
    ),
    textArea(
      "matrix",
      translate("chart.field.matrix"),
      translate("chart.heatmap.defaultMatrix"),
      { description: translate("chart.field.matrixDesc") }
    ),
    toggle("showVisualMap", translate("chart.field.showVisualMap"), true),
    color("lowColor", translate("chart.field.lowColor"), "#2563EB"),
    color("highColor", translate("chart.field.highColor"), "#F97316"),
  ];

  render({ values }) {
    return <HeatmapChart values={values as LooseObject} />;
  }
}

export { HeatmapChartPlugin };
export default HeatmapChartPlugin;
