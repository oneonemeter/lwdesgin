import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  text,
  textArea,
  toggle,
} from "/@/components/attrs/schema";
import {
  chartDataItemStyleFields,
  chartLegendDisplayFields,
  chartNodeAttrs,
  chartTitleFields,
} from "../commonFields";
import { Line } from "./line";
import lineIcon from "./line.svg";

/** Linechart：组态相关类 */
class Linechart extends CommonComponentPlugin {
  id = "shape-line";
  name = translate("chart.oldTrendChart");
  group = translate("plugins.chart");
  icon = lineIcon;
  size = { width: 300, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["rows"],
    valueType: "any" as const,
  };
  fields = [
    ...chartTitleFields(translate("chart.type.line"), {
      maxLength: 32,
    }),
    ...chartLegendDisplayFields(),
    // 数据项文字颜色由 lengendColor 单独控制，这里提供字体与字号
    ...chartDataItemStyleFields({ showColor: false }),
    toggle("xAxisShow", translate("chart.field.xAxisShow"), true),
    color("xAxisColor", translate("chart.field.xAxisColor"), "black"),
    color("xAxisFontColor", translate("chart.field.xAxisText"), "black"),
    toggle("xAxisBound", translate("chart.field.xAxisBound"), true),
    toggle("yAxisShow", translate("chart.field.yAxisShow"), true),
    color("yAxisColor", translate("chart.field.yAxisColor"), "black"),
    color("yAxisFontColor", translate("chart.field.yAxisText"), "black"),
    toggle("yAxisBound", translate("chart.field.yAxisBound"), true),
    toggle("areaIsShow", translate("chart.field.areaFill"), false),
    toggle("imgChoice", translate("chart.field.tools"), true),
    toggle("timeChoice", translate("chart.field.timeSelect"), false),
    color("areaColor", translate("general.cell.body.fill"), "rgba(58,77,233,0.3)"),
    text(
      "categories",
      translate("chart.field.series"),
      translate("chart.line.defaultSeries"),
      { maxLength: 200 }
    ),
    textArea(
      "rows",
      translate("chart.field.rows"),
      translate("chart.line.defaultRows"),
      { description: translate("chart.field.rowsDesc") }
    ),
  ];

  render({ values }) {
    return <Line values={values as LooseObject} />;
  }
}

export { Linechart };
