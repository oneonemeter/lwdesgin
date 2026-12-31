import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, text, toggle } from "/@/components/attrs/schema";
import {
  SCREEN_ACCENT,
  SCREEN_FILL,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
  clampPercent,
  formatMetric,
} from "../shared";
import tankIcon from "./tank.svg";

interface TankViewProps {
  node: Node;
  values: LooseObject;
}

function TankView({ values }: TankViewProps) {
  const percent = clampPercent(values.level, values.max);
  const liquid =
    typeof values.liquidColor === "string" && values.liquidColor
      ? values.liquidColor
      : SCREEN_ACCENT;
  const label = String(values.label ?? "");
  const showValue = values.showValue !== false;
  const showLabel = values.showLabel !== false;
  const unit = String(values.unit ?? "");
  const innerTop = 12;
  const innerBottom = 104;
  const liquidHeight = ((innerBottom - innerTop) * percent) / 100;
  const liquidY = innerBottom - liquidHeight;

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
          viewBox="0 0 100 116"
          style={{ width: "100%", height: "100%", display: "block" }}
          preserveAspectRatio="xMidYMid meet"
        >
          <rect
            x="20"
            y="8"
            width="60"
            height="100"
            rx="6"
            fill={SCREEN_FILL}
            stroke={SCREEN_ACCENT}
            strokeWidth="3"
          />
          {liquidHeight > 0 ? (
            <rect
              x="23"
              y={liquidY}
              width="54"
              height={liquidHeight}
              rx="3"
              fill={liquid}
              opacity="0.55"
            />
          ) : null}
          <line x1="20" y1="104" x2="14" y2="104" stroke={SCREEN_TEXT_DIM} strokeWidth="2" />
          <line x1="20" y1="8" x2="14" y2="8" stroke={SCREEN_TEXT_DIM} strokeWidth="2" />
        </svg>
        {showValue ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: SCREEN_TEXT,
              fontSize: 16,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              pointerEvents: "none",
            }}
          >
            {`${formatMetric(percent, 0)}${unit}`}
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

/** 水箱 / 补水装置：level 控制液位高度 */
class ScreenTank extends CommonComponentPlugin {
  id = "shape-screen-tank";
  name = translate("screen.tank");
  group = translate("plugins.screen");
  icon = tankIcon;
  size = { width: 100, height: 130 };
  runtime = { valuePath: ["level"], valueType: "number" as const };
  fields = [
    text("label", translate("screen.field.label"), translate("screen.tank.defaultLabel"), {
      maxLength: 40,
    }),
    number("level", translate("screen.field.value"), 60),
    number("max", translate("screen.field.max"), 100, { min: 1 }),
    text("unit", translate("screen.field.unit"), "%", { maxLength: 8 }),
    toggle("showValue", translate("screen.field.showValue"), true),
    toggle("showLabel", translate("screen.field.showLabel"), true),
    color("liquidColor", translate("screen.tank.liquidColor"), ""),
  ];

  render({ node, values }) {
    return <TankView node={node} values={values as LooseObject} />;
  }
}

export { ScreenTank };
export default ScreenTank;
