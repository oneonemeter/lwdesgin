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
import fanIcon from "./fan.svg";

interface FanViewProps {
  node: Node;
  values: LooseObject;
}

function FanView({ node, values }: FanViewProps) {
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
  const spinDuration = Math.max(0.4, Number(values.speed) || 2);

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
        <circle cx="50" cy="50" r="43" fill={SCREEN_FILL} stroke={accent} strokeWidth="3" />
        <g>
          {[0, 90, 180, 270].map((angle) => (
            <path
              key={angle}
              d="M50 50 Q 38 32 50 14 Q 62 32 50 50 Z"
              fill={accent}
              opacity="0.8"
              transform={`rotate(${angle} 50 50)`}
            />
          ))}
          {runtime && running ? (
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 50 50"
              to="360 50 50"
              dur={`${spinDuration}s`}
              repeatCount="indefinite"
            />
          ) : null}
        </g>
        <circle cx="50" cy="50" r="7" fill={accent} />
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

/** 风机：running 驱动叶片旋转 */
class ScreenFan extends CommonComponentPlugin {
  id = "shape-screen-fan";
  name = translate("screen.fan");
  group = translate("plugins.screen");
  icon = fanIcon;
  size = { width: 100, height: 120 };
  runtime = { valuePath: ["running"], valueType: "boolean" as const };
  fields = [
    text("label", translate("screen.field.label"), translate("screen.fan.defaultLabel"), {
      maxLength: 40,
    }),
    toggle("running", translate("screen.field.running"), true),
    toggle("showLabel", translate("screen.field.showLabel"), true),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ node, values }) {
    return <FanView node={node} values={values as LooseObject} />;
  }
}

export { ScreenFan };
export default ScreenFan;
