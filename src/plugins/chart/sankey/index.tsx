import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { textArea } from "/@/components/attrs/schema";
import {
  chartDataItemStyleFields,
  chartLabelFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  sankeyColorItems,
} from "../commonFields";
import SankeyChart from "./SankeyChart";
import icon from "./sankey.svg";

/** sankey 图表插件 */
class SankeyChartPlugin extends CommonComponentPlugin {
  id = "shape-sankey";
  name = translate("chart.sankey");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 400, height: 280 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["links"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.sankey")),
    ...chartTooltipFields(),
    ...chartDataItemStyleFields({ resolveItems: sankeyColorItems }),
    ...chartLabelFields({ showColor: false }),
    textArea(
      "links",
      translate("chart.field.links"),
      translate("chart.sankey.defaultLinks"),
      { description: translate("chart.field.linksDesc") }
    ),
  ];

  render({ values }) {
    return <SankeyChart values={values as LooseObject} />;
  }
}

export { SankeyChartPlugin };
export default SankeyChartPlugin;
