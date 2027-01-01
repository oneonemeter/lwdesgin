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
import TreemapChart from "./TreemapChart";
import icon from "./treemap.svg";

/** treemap 图表插件 */
class TreemapChartPlugin extends CommonComponentPlugin {
  id = "shape-treemap";
  name = translate("chart.treemap");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 360, height: 260 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["data"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.treemap")),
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
    return <TreemapChart values={values as LooseObject} />;
  }
}

export { TreemapChartPlugin };
export default TreemapChartPlugin;
