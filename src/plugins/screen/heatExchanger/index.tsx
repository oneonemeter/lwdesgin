import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, text, toggle } from "/@/components/attrs/schema";
import {
  SCREEN_ACCENT,
  SCREEN_FILL,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
  formatMetric,
  toNumber,
} from "../shared";
import heatExchangerIcon from "./heatExchanger.svg";

interface HeatExchangerViewProps {
  node: Node;
  values: LooseObject;
}

function HeatExchangerView({ values }: HeatExchangerViewProps) {
  const running = values.running !== false;
  const accent =
    typeof values.color === "string" && values.color
      ? values.color
      : running
        ? SCREEN_ACCENT
        : SCREEN_TEXT_DIM;
  const unit = String(values.unit ?? "");
  const hot = toNumber(values.hotTemp, 85);
  const cold = toNumber(values.coldTemp, 60);
  const showValues = values.showValues !== false;
  const label = String(values.label ?? "");

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <svg
        viewBox="0 0 100 100"
        style={{ flex: 1, minHeight: 0, width: "100%" }}
        preserveAspectRatio="xMidYMid meet"
      >
        <rect
          x="18"
          y="28"
          width="64"
          height="46"
          rx="8"
          fill={SCREEN_FILL}
          stroke={accent}
          strokeWidth="3"
        />
        <path
          d="M27 38 H63 V50 H27 V62 H63"
          fill="none"
          stroke={accent}
          strokeWidth="2"
          strokeLinejoin="round"
          opacity="0.8"
        />
        <circle cx="28" cy="28" r="3.5" fill={accent} />
        <circle cx="72" cy="74" r="3.5" fill={accent} />
        {showValues ? (
          <>
            <text
              x="28"
              y="18"
              textAnchor="middle"
              fontSize="12"
              fill={SCREEN_TEXT}
              fontWeight="600"
            >
              {`${formatMetric(hot, 0)}${unit}`}
            </text>
            <text
              x="72"
              y="92"
              textAnchor="middle"
              fontSize="12"
              fill={SCREEN_TEXT_DIM}
              fontWeight="600"
            >
              {`${formatMetric(cold, 0)}${unit}`}
            </text>
          </>
        ) : null}
      </svg>
      <div
        style={{
          fontSize: 12,
          color: SCREEN_TEXT,
          maxWidth: "100%",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          padding: "0 4px",
          lineHeight: 1.4,
          flexShrink: 0,
        }}
      >
        {label}
      </div>
    </div>
  );
}

/** 换热器：显示一二次侧温度，running 控制高亮 */
class ScreenHeatExchanger extends CommonComponentPlugin {
  id = "shape-screen-heat-exchanger";
  name = translate("screen.heatExchanger");
  group = translate("plugins.screen");
  icon = heatExchangerIcon;
  size = { width: 110, height: 120 };
  runtime = { valuePath: ["running"], valueType: "boolean" as const };
  fields = [
    text("label", translate("screen.field.label"), translate("screen.heatExchanger.defaultLabel"), {
      maxLength: 40,
    }),
    toggle("running", translate("screen.field.running"), true),
    number("hotTemp", translate("screen.heatExchanger.hotTemp"), 85),
    number("coldTemp", translate("screen.heatExchanger.coldTemp"), 60),
    text("unit", translate("screen.field.unit"), translate("screen.unit.celsius"), {
      maxLength: 8,
    }),
    toggle("showValues", translate("screen.heatExchanger.showValues"), true),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ node, values }) {
    return <HeatExchangerView node={node} values={values as LooseObject} />;
  }
}

export { ScreenHeatExchanger };
export default ScreenHeatExchanger;
