import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { text, textArea } from "/@/components/attrs/schema";
import {
  chartDataItemStyleFields,
  chartLabelFields,
  chartLegendDisplayFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
  themeRiverColorItems,
} from "../commonFields";
import ThemeRiverChart from "./ThemeRiverChart";
import icon from "./themeRiver.svg";

/** themeRiver 图表插件 */
class ThemeRiverChartPlugin extends CommonComponentPlugin {
  id = "shape-theme-river";
  name = translate("chart.themeRiver");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 380, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["rows"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.themeRiver")),
    ...chartTooltipFields(),
    ...chartLegendDisplayFields({ showColor: false }),
    ...chartLabelFields({ showColor: false }),
    ...chartDataItemStyleFields({ resolveItems: themeRiverColorItems }),
    text(
      "categories",
      translate("chart.field.categories"),
      translate("chart.themeRiver.defaultCategories"),
      { maxLength: 200 }
    ),
    textArea(
      "rows",
      translate("chart.themeRiver.rows"),
      translate("chart.themeRiver.defaultRows"),
      { description: translate("chart.themeRiver.rowsDesc") }
    ),
  ];

  render({ values }) {
    return <ThemeRiverChart values={values as LooseObject} />;
  }
}

export { ThemeRiverChartPlugin };
export default ThemeRiverChartPlugin;
