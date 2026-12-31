import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  number,
  select,
  text,
  toggle,
} from "/@/components/attrs/schema";
import {
  SCREEN_ACCENT,
  SCREEN_TEXT,
  SCREEN_TRACK,
  clamp,
  clampPercent,
  toNumber,
} from "../shared";
import progressIcon from "./progressBar.svg";

/** 进度条：横向 / 环形，支持绑定百分比或实际值（配有最大值） */
class ScreenProgressBar extends CommonComponentPlugin {
  id = "shape-screen-progress";
  name = translate("screen.progressBar");
  group = translate("plugins.screen");
  icon = progressIcon;
  size = { width: 220, height: 48 };
  runtime = { valuePath: ["value"], valueType: "number" as const };
  fields = [
    select("shapeType", translate("screen.field.shape"), "line", [
      { value: "line", labelKey: "screen.progress.type.line" },
      { value: "circle", labelKey: "screen.progress.type.circle" },
    ]),
    number("value", translate("screen.field.value"), 60),
    number("max", translate("screen.field.max"), 100, { min: 1 }),
    number("precision", translate("screen.field.precision"), 0, {
      min: 0,
      max: 6,
      step: 1,
    }),
    text("unit", translate("screen.field.unit"), "", { maxLength: 12 }),
    toggle("showText", translate("screen.progress.showText"), true),
    number("height", translate("screen.field.thickness"), 10, {
      min: 2,
      max: 60,
      step: 1,
    }),
    color("barColor", translate("screen.field.barColor"), ""),
    color("trackColor", translate("screen.field.trackColor"), ""),
  ];

  render({ values }) {
    const percent = clampPercent(values.value, values.max);
    const barColor =
      typeof values.barColor === "string" && values.barColor
        ? values.barColor
        : SCREEN_ACCENT;
    const trackColor =
      typeof values.trackColor === "string" && values.trackColor
        ? values.trackColor
        : SCREEN_TRACK;
    const thickness = clamp(toNumber(values.height, 10), 2, 60);
    const precision = toNumber(values.precision, 0);
    const unit = String(values.unit ?? "");
    const showText = values.showText !== false;
    const textColor = SCREEN_TEXT;

    if (values.shapeType === "circle") {
      const radius = 42;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference * (1 - percent / 100);
      return (
        <div
          style={{
            width: "100%",
            height: "100%",
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            viewBox="0 0 100 100"
            style={{ width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%" }}
          >
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={trackColor}
              strokeWidth={Math.max(4, thickness * 0.8)}
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={barColor}
              strokeWidth={Math.max(4, thickness * 0.8)}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform="rotate(-90 50 50)"
            />
          </svg>
          {showText ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: textColor,
                fontSize: 16,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {percent.toFixed(Math.min(1, precision))}
              {unit || "%"}
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 6,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: "100%",
            height: thickness,
            borderRadius: thickness,
            background: trackColor,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${percent}%`,
              height: "100%",
              borderRadius: thickness,
              background: `linear-gradient(90deg, ${barColor}88, ${barColor})`,
              transition: "width 0.3s ease",
            }}
          />
        </div>
        {showText ? (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              color: textColor,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <span>
              {toNumber(values.value, 0).toFixed(precision)}
              {unit}
            </span>
            <span>{percent.toFixed(Math.min(1, precision))}%</span>
          </div>
        ) : null}
      </div>
    );
  }
}

export { ScreenProgressBar };
export default ScreenProgressBar;
