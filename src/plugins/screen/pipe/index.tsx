import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, select, toggle } from "/@/components/attrs/schema";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import {
  SCREEN_ACCENT,
  SCREEN_TEXT_DIM,
  clamp,
  toNumber,
} from "../shared";
import pipeIcon from "./pipe.svg";

/** 管道：水平 / 垂直，flow 为真时显示流动动画 */
class ScreenPipe extends CommonComponentPlugin {
  id = "shape-screen-pipe";
  name = translate("screen.pipe");
  group = translate("plugins.screen");
  icon = pipeIcon;
  size = { width: 200, height: 24 };
  runtime = { valuePath: ["flow"], valueType: "boolean" as const };
  fields = [
    select("direction", translate("screen.field.direction"), "horizontal", [
      { value: "horizontal", labelKey: "screen.direction.horizontal" },
      { value: "vertical", labelKey: "screen.direction.vertical" },
    ]),
    number("thickness", translate("screen.field.thickness"), 14, {
      min: 2,
      max: 120,
    }),
    color("color", translate("screen.field.color"), ""),
    toggle("flow", translate("screen.pipe.flow"), true),
    number("flowSpeed", translate("screen.field.speed"), 60, {
      min: 10,
      max: 600,
    }),
  ];

  render({ values }) {
    const vertical = values.direction === "vertical";
    const thickness = clamp(toNumber(values.thickness, 14), 2, 120);
    const color =
      typeof values.color === "string" && values.color
        ? values.color
        : SCREEN_ACCENT;
    const flow = values.flow !== false;
    const runtime = isRuntimeMode();
    const speed = Math.max(10, toNumber(values.flowSpeed, 60));
    const dash = thickness * 2;
    const gap = thickness * 2.6;
    const duration = Math.max(0.3, (dash + gap) / speed);
    const stroke = flow ? color : SCREEN_TEXT_DIM;
    const coords = vertical
      ? { x1: "50%", y1: "2%", x2: "50%", y2: "98%" }
      : { x1: "2%", y1: "50%", x2: "98%", y2: "50%" };

    return (
      <svg
        width="100%"
        height="100%"
        style={{ display: "block", overflow: "visible" }}
      >
        <line
          {...coords}
          stroke={stroke}
          strokeWidth={thickness}
          strokeLinecap="round"
          opacity={flow ? 0.85 : 0.5}
        />
        {runtime && flow ? (
          <line
            {...coords}
            stroke="#ffffff"
            strokeWidth={thickness}
            strokeLinecap="round"
            opacity={0.55}
            strokeDasharray={`${dash} ${gap}`}
          >
            <animate
              attributeName="stroke-dashoffset"
              from="0"
              to={-(dash + gap)}
              dur={`${duration.toFixed(2)}s`}
              repeatCount="indefinite"
            />
          </line>
        ) : null}
      </svg>
    );
  }
}

export { ScreenPipe };
export default ScreenPipe;
