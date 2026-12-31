import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import type { chanDataInterface, valuesInterface } from "/@/interface";
import { saveLengendData } from "/@/utils/saveLengendData";
import { color, number } from "/@/components/attrs/schema";
import {
  chartLegendField,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
} from "../commonFields";
import { Radar } from "./radar";
import radarIcon from "./radar.svg";

/** Radarchart：组态相关类 */
class Radarchart extends CommonComponentPlugin<valuesInterface> {
  id = "shape-radar";
  name = translate("chart.radar");
  group = translate("plugins.chart");
  icon = radarIcon;
  size = { width: 410, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["lengendsData", "saveDataArr"],
    valueType: "any" as const,
  };
  fields = [
    ...chartTitleFields(translate("chart.radar")),
    ...chartTooltipFields(),
    number("maxValue", translate("common.input.max"), 5, { max: 1000000000000000 }),
    color("areaColor", translate("general.cell.body.fill"), "blue"),
    chartLegendField({ type: "radar", dataKey: "lengendsData" }),
  ];

  render({ node, values }) {
    saveLengendData(node.id, "lengendsData");
    const config: chanDataInterface = {
      values,
      cellId: node.id,
    };
    return <Radar changeData={config} />;
  }
}

export { Radarchart };
