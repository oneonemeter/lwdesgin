import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, text, toggle } from "/@/components/attrs/schema";
import {
  SCREEN_ACCENT,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
  SCREEN_TRACK,
  clamp,
  formatMetric,
  toNumber,
} from "../shared";
import gaugeIcon from "./gauge.svg";

interface GaugeViewProps {
  node: Node;
  values: LooseObject;
}

const START_ANGLE = 150;
const SWEEP_ANGLE = 240;
const CENTER_X = 50;
const CENTER_Y = 48;
const RADIUS = 34;

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER_X + radius * Math.cos(rad),
    y: CENTER_Y + radius * Math.sin(rad),
  };
}

function GaugeView({ values }: GaugeViewProps) {
  const min = toNumber(values.min, 0);
  const max = toNumber(values.max, 100);
  const value = toNumber(values.value, 0);
  const precision = toNumber(values.precision, 1);
  const unit = String(values.unit ?? "");
  const accent =
    typeof values.color === "string" && values.color
      ? values.color
      : SCREEN_ACCENT;
  const label = String(values.label ?? "");
  const showValue = values.showValue !== false;
  const showLabel = values.showLabel !== false;
  const ratio = max > min ? clamp((value - min) / (max - min), 0, 1) : 0;
  const start = polar(START_ANGLE, RADIUS);
  const end = polar(START_ANGLE + SWEEP_ANGLE, RADIUS);
  const baseArc = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 1 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  const valueAngle = START_ANGLE + SWEEP_ANGLE * ratio;
  const valuePoint = polar(valueAngle, RADIUS);
  const largeArc = SWEEP_ANGLE * ratio > 180 ? 1 : 0;
  const valueArc =
    ratio > 0.001
      ? `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${valuePoint.x.toFixed(2)} ${valuePoint.y.toFixed(2)}`
      : "";
  const needle = polar(valueAngle, RADIUS - 8);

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
      <div style={{ flex: 1, minHeight: 0, width: "100%", position: "relative" }}>
        <svg
          viewBox="0 0 100 82"
          style={{ width: "100%", height: "100%", display: "block" }}
          preserveAspectRatio="xMidYMid meet"
        >
          <path d={baseArc} fill="none" stroke={SCREEN_TRACK} strokeWidth="6" strokeLinecap="round" />
          {valueArc ? (
            <path d={valueArc} fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" />
          ) : null}
          {Array.from({ length: 11 }).map((_, index) => {
            const angle = START_ANGLE + (SWEEP_ANGLE * index) / 10;
            const outer = polar(angle, RADIUS + 1);
            const inner = polar(angle, RADIUS - 4);
            return (
              <line
                key={index}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={SCREEN_TEXT_DIM}
                strokeWidth="1"
                opacity="0.45"
              />
            );
          })}
          <line
            x1={CENTER_X}
            y1={CENTER_Y}
            x2={needle.x}
            y2={needle.y}
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx={CENTER_X} cy={CENTER_Y} r="4" fill={accent} />
        </svg>
        {showValue ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: "2%",
              textAlign: "center",
              color: SCREEN_TEXT,
              fontSize: 15,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              pointerEvents: "none",
            }}
          >
            {`${formatMetric(value, precision)}${unit}`}
          </div>
        ) : null}
      </div>
      {showLabel ? (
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
      ) : null}
    </div>
  );
}

/** 仪表：温度 / 压力 / 流量等模拟量表盘 */
class ScreenGauge extends CommonComponentPlugin {
  id = "shape-screen-gauge";
  name = translate("screen.gauge");
  group = translate("plugins.screen");
  icon = gaugeIcon;
  size = { width: 140, height: 130 };
  runtime = { valuePath: ["value"], valueType: "number" as const };
  fields = [
    text("label", translate("screen.field.label"), translate("screen.gauge.defaultLabel"), {
      maxLength: 40,
    }),
    number("value", translate("screen.field.value"), 0),
    number("min", translate("screen.field.min"), 0),
    number("max", translate("screen.field.max"), 100),
    text("unit", translate("screen.field.unit"), "", { maxLength: 12 }),
    number("precision", translate("screen.field.precision"), 1, {
      min: 0,
      max: 4,
      step: 1,
    }),
    toggle("showValue", translate("screen.field.showValue"), true),
    toggle("showLabel", translate("screen.field.showLabel"), true),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ node, values }) {
    return <GaugeView node={node} values={values as LooseObject} />;
  }
}

export { ScreenGauge };
export default ScreenGauge;
