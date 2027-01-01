import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { textArea } from "/@/components/attrs/schema";
import {
  chartDataItemStyleFields,
  chartLabelFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  chartUnitField,
  hierarchyColorItems,
} from "../commonFields";
import SunburstChart from "./SunburstChart";
import icon from "./sunburst.svg";

/** sunburst 图表插件 */
class SunburstChartPlugin extends CommonComponentPlugin {
  id = "shape-sunburst";
  name = translate("chart.sunburst");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 320, height: 300 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["data"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.sunburst")),
    ...chartTooltipFields(),
    ...chartDataItemStyleFields({
      fontColorDefault: "#ffffff",
      resolveItems: hierarchyColorItems,
    }),
    ...chartLabelFields({ showColor: false }),
    chartUnitField(),
    textArea(
      "data",
      translate("chart.field.hierarchy"),
      translate("chart.hierarchy.defaultData"),
      { description: translate("chart.field.hierarchyDesc") }
    ),
  ];

  render({ values }) {
    return <SunburstChart values={values as LooseObject} />;
  }
}

export { SunburstChartPlugin };
export default SunburstChartPlugin;
