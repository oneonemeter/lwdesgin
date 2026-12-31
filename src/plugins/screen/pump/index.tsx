import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, text, toggle } from "/@/components/attrs/schema";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import {
  SCREEN_ACCENT,
  SCREEN_FILL,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
} from "../shared";
import pumpIcon from "./pump.svg";

interface PumpViewProps {
  node: Node;
  values: LooseObject;
}

function PumpView({ node, values }: PumpViewProps) {
  const running = values.running !== false;
  const runtime = isRuntimeMode();
  const accent =
    typeof values.color === "string" && values.color
      ? values.color
      : running
        ? SCREEN_ACCENT
        : SCREEN_TEXT_DIM;
  const label = String(values.label ?? "");
  const showLabel = values.showLabel !== false;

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
        <line x1="2" y1="60" x2="26" y2="60" stroke={accent} strokeWidth="8" strokeLinecap="round" />
        <line x1="50" y1="34" x2="50" y2="4" stroke={accent} strokeWidth="8" strokeLinecap="round" />
        <circle cx="50" cy="60" r="26" fill={SCREEN_FILL} stroke={accent} strokeWidth="3" />
        <g transform="translate(50 60)">
          <g>
            {[0, 90, 180, 270].map((angle) => (
              <line
                key={angle}
                x1="0"
                y1="0"
                x2="0"
                y2="-18"
                stroke={accent}
                strokeWidth="4"
                strokeLinecap="round"
                transform={`rotate(${angle})`}
              />
            ))}
            {runtime && running ? (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0"
                to="360"
                dur="1.4s"
                repeatCount="indefinite"
              />
            ) : null}
          </g>
          <circle r="5" fill={accent} />
        </g>
        <path d="M20 80 L30 70 M38 84 L44 74" stroke={accent} strokeWidth="2" opacity="0.6" />
      </svg>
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

/** 水泵：running 驱动叶轮旋转 */
class ScreenPump extends CommonComponentPlugin {
  id = "shape-screen-pump";
  name = translate("screen.pump");
  group = translate("plugins.screen");
  icon = pumpIcon;
  size = { width: 90, height: 110 };
  runtime = { valuePath: ["running"], valueType: "boolean" as const };
  fields = [
    text("label", translate("screen.field.label"), translate("screen.pump.defaultLabel"), {
      maxLength: 40,
    }),
    toggle("running", translate("screen.field.running"), true),
    toggle("showLabel", translate("screen.field.showLabel"), true),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ node, values }) {
    return <PumpView node={node} values={values as LooseObject} />;
  }
}

export { ScreenPump };
export default ScreenPump;
