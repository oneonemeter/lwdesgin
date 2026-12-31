import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import type { chanDataInterface, valuesInterface } from "/@/interface";
import { prefix } from "/@/utils/config";
import {
  color,
  stringArray,
  toggle,
} from "/@/components/attrs/schema";
import {
  chartDataItemStyleFields,
  chartLegendDisplayFields,
  chartLegendField,
  chartNodeAttrs,
  chartTitleFields,
} from "../commonFields";
import { Line } from "./line";
import lineIcon from "./line.svg";
import styles from "./index.module.less";

/** Linechart：组态相关类 */
class Linechart extends CommonComponentPlugin<valuesInterface> {
  id = "shape-line";
  name = translate("chart.oldTrendChart");
  group = translate("plugins.chart");
  icon = lineIcon;
  size = { width: 300, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["lengendsData", "saveDataArr"],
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
    stringArray("xAxisData", translate("chart.field.xAxisData"), []),
    chartLegendField({
      type: "chart.type.line",
      dataKey: "lengendsData",
      value: [0],
      props: { lineValues: true },
    }),
  ];

  render({ node, values }) {
    const config: chanDataInterface = {
      values,
      cellId: node.id,
      node,
    };
    const inner = location.href.includes(`${prefix}/editor`);
    return (
      <div>
        <div className={inner ? styles.inner : ""}></div>
        <Line changeData={config} />
      </div>
    );
  }
}

export { Linechart };
