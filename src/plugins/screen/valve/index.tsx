import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, text, toggle } from "/@/components/attrs/schema";
import {
  SCREEN_DANGER,
  SCREEN_OK,
  SCREEN_TEXT,
} from "../shared";
import valveIcon from "./valve.svg";

interface ValveViewProps {
  node: Node;
  values: LooseObject;
}

function ValveView({ values }: ValveViewProps) {
  const open = values.open !== false;
  const accent = open
    ? typeof values.openColor === "string" && values.openColor
      ? values.openColor
      : SCREEN_OK
    : typeof values.closedColor === "string" && values.closedColor
      ? values.closedColor
      : SCREEN_DANGER;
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
        <path
          d="M18 36 L50 58 L18 80 Z"
          fill={open ? accent : "transparent"}
          fillOpacity="0.3"
          stroke={accent}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M82 36 L50 58 L82 80 Z"
          fill={open ? accent : "transparent"}
          fillOpacity="0.3"
          stroke={accent}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <line x1="50" y1="58" x2="50" y2="30" stroke={accent} strokeWidth="3" />
        <circle
          cx="50"
          cy="22"
          r="9"
          fill={open ? accent : "transparent"}
          fillOpacity="0.25"
          stroke={accent}
          strokeWidth="3"
        />
        {!open ? (
          <line x1="42" y1="70" x2="58" y2="46" stroke={accent} strokeWidth="2" opacity="0.7" />
        ) : null}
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

/** 阀门：open 切换开闭状态颜色 */
class ScreenValve extends CommonComponentPlugin {
  id = "shape-screen-valve";
  name = translate("screen.valve");
  group = translate("plugins.screen");
  icon = valveIcon;
  size = { width: 80, height: 100 };
  runtime = { valuePath: ["open"], valueType: "boolean" as const };
  fields = [
    text("label", translate("screen.field.label"), translate("screen.valve.defaultLabel"), {
      maxLength: 40,
    }),
    toggle("open", translate("screen.field.open"), true),
    toggle("showLabel", translate("screen.field.showLabel"), true),
    color("openColor", translate("screen.valve.openColor"), ""),
    color("closedColor", translate("screen.valve.closedColor"), ""),
  ];

  render({ node, values }) {
    return <ValveView node={node} values={values as LooseObject} />;
  }
}

export { ScreenValve };
export default ScreenValve;
