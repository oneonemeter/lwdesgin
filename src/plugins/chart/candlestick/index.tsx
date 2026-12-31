import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, textArea } from "/@/components/attrs/schema";
import {
  chartAxisFields,
  chartDataItemStyleFields,
  chartLabelFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
} from "../commonFields";
import CandlestickChart from "./CandlestickChart";
import icon from "./candlestick.svg";

/** candlestick 图表插件 */
class CandlestickChartPlugin extends CommonComponentPlugin {
  id = "shape-candlestick";
  name = translate("chart.candlestick");
  group = translate("plugins.chart");
  icon = icon;
  size = { width: 380, height: 260 };
  nodeAttrs = chartNodeAttrs;
  runtime = { valuePath: ["data"], valueType: "any" as const };
  fields = [
    ...chartTitleFields(translate("chart.candlestick")),
    ...chartTooltipFields(),
    ...chartLabelFields({ showDefault: false }).filter(
      (field) => field.key !== "labelColor"
    ),
    ...chartDataItemStyleFields({ showColor: false }),
    ...chartAxisFields(),
    textArea(
      "data",
      translate("chart.field.ohlc"),
      translate("chart.candlestick.defaultData"),
      { description: translate("chart.field.ohlcDesc") }
    ),
    color("upColor", translate("chart.field.upColor"), "#EF4444"),
    color("downColor", translate("chart.field.downColor"), "#16A34A"),
  ];

  render({ values }) {
    return <CandlestickChart values={values as LooseObject} />;
  }
}

export { CandlestickChartPlugin };
export default CandlestickChartPlugin;
