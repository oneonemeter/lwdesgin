import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { number, text, textArea } from "/@/components/attrs/schema";
import {
  chartAxisFields,
  chartDataItemStyleFields,
  chartLabelFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  scatterColorItems,
} from "../commonFields";
import ScatterChart from "./ScatterChart";
import icon from "./scatter.svg";

/** scatter 图表插件 */
class ScatterChartPlugin extends CommonComponentPlugin {
  id = "shape-scatter";
  name = translate("chart.scatter");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 320, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["points"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.scatter")),
    ...chartTooltipFields(),
    ...chartLabelFields({ showDefault: false }).filter(
      (field) => field.key !== "labelColor"
    ),
    ...chartDataItemStyleFields({ resolveItems: scatterColorItems }),
    ...chartAxisFields(),
    text(
      "xAxisName",
      translate("chart.field.xAxisName"),
      translate("chart.scatter.defaultXAxisName"),
      { maxLength: 20 }
    ),
    text(
      "yAxisName",
      translate("chart.field.yAxisName"),
      translate("chart.scatter.defaultYAxisName"),
      { maxLength: 20 }
    ),
    number("symbolSize", translate("chart.field.symbolSize"), 12, {
      min: 2,
      max: 100,
    }),
    textArea(
      "points",
      translate("chart.field.points"),
      translate("chart.scatter.defaultPoints"),
      { description: translate("chart.field.pointsDesc") }
    ),
  ];

  render({ values }) {
    return <ScatterChart values={values as LooseObject} />;
  }
}

export { ScatterChartPlugin };
export default ScatterChartPlugin;
