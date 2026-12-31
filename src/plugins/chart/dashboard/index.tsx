import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import type {
  chanDataInterface,
  valuesInterface,
} from "/@/interface/dashboard";
import { color, number, toggle } from "/@/components/attrs/schema";
import { chartNodeAttrs, chartTitleFields } from "../commonFields";
import { Dashboard } from "./dashboard";
import dashboardIcon from "./dashboard.svg";

/** Dishchart：组态相关类 */
class Dishchart extends CommonComponentPlugin<valuesInterface> {
  id = "shape-dashboard";
  name = translate("chart.dashboard");
  group = translate("plugins.chart");
  icon = dashboardIcon;
  size = { width: 280, height: 280 };
  nodeAttrs = chartNodeAttrs;
  runtime = {
    valuePath: ["lengendsData", "value"],
    valueType: "any" as const,
  };
  fields = [
    ...chartTitleFields(translate("chart.dashboard.todayUsage"), {
      maxLength: 16,
      colorDefault: "#003D79",
      directionDefault: "chart.position.center",
    }),
    number("fontSize", translate("digital.textsize"), 14, {
      min: 12,
      max: 200,
    }),
    number("startAngle", translate("chart.dashboard.startAngle"), 225),
    number("endAngle", translate("chart.dashboard.endAngle"), -45),
    toggle("pointfixed", translate("chart.dashboard.pointerFixed"), true),
    color("pointerColor", translate("chart.dashboard.pointerColor"), "#7494c8"),
    number("chartData", translate("digital.value"), 30, { min: 0, max: 100 }),
    color("chartColor", translate("chart.dashboard.valueColor"), "black"),
    number("chartSize", translate("chart.dashboard.valueSize"), 23, { max: 100 }),
    color("scaleColor", translate("chart.dashboard.tickColor"), "black"),
    number("scaleSize", translate("chart.dashboard.tickSize"), 15, { max: 100 }),
    number("max", translate("chart.dashboard.max"), 100),
    number("min", translate("chart.dashboard.min"), 0),
    number("part1Data", translate("chart.dashboard.zone1Range"), 20),
    number("part2Data", translate("chart.dashboard.zone2Range"), 80),
    color("part1Color", translate("chart.dashboard.zone1Color"), "#57C181"),
    color("part2Color", translate("chart.dashboard.zone2Color"), "#2CABE2"),
    color("part3Color", translate("chart.dashboard.zone3Color"), "#FE504F"),
  ];

  render({ values }) {
    const config: chanDataInterface = {
      values,
    };
    config.values.chartData = Math.min(
      Number(config.values.max),
      Math.max(Number(config.values.min), Number(config.values.chartData))
    );
    return <Dashboard changeData={config} />;
  }
}

export { Dishchart };
