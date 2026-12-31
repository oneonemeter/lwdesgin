import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, textArea } from "/@/components/attrs/schema";
import {
  chartDataItemStyleFields,
  chartNodeAttrs,
  chartTitleFields,
  chartTooltipFields,
} from "../commonFields";
import { Radar } from "./radar";
import radarIcon from "./radar.svg";

/** Radarchart：组态相关类 */
class Radarchart extends CommonComponentPlugin {
  id = "shape-radar";
  name = translate("chart.radar");
  group = translate("plugins.chart");
  icon = radarIcon;
  size = { width: 410, height: 250 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["items"],
    valueType: "any" as const,
  };
  fields = [
    ...chartTitleFields(translate("chart.radar")),
    ...chartTooltipFields(),
    ...chartDataItemStyleFields({ showColor: false }),
    number("maxValue", translate("common.input.max"), 100, { max: 1000000000000000 }),
    color("areaColor", translate("general.cell.body.fill"), "blue"),
    textArea(
      "items",
      translate("chart.field.items"),
      translate("chart.radar.defaultItems"),
      { description: translate("chart.field.itemsDesc") }
    ),
  ];

  render({ values }) {
    return <Radar values={values as LooseObject} />;
  }
}

export { Radarchart };
