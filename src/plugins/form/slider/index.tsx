import { Slider as AntSlider } from "antd";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  number,
  text,
  toggle,
} from "/@/components/attrs/schema";
import {
  SCREEN_ACCENT,
  SCREEN_TEXT,
  SCREEN_TRACK,
  clamp,
  patchNodeValues,
  toNumber,
} from "../../screen/shared";
import { AntdWidgetProvider } from "../../antd/widgetTheme";
import { interactionStyle } from "../../antd/widgetRuntime";
import sliderIcon from "./slider.svg";

/** 滑动输入条：可调参数控件，拖动时通过双向绑定把数值写回变量 */
class Slider extends CommonComponentPlugin {
  id = "shape-slider";
  name = translate("form.slider");
  group = translate("plugins.form");
  icon = sliderIcon;
  size = { width: 220, height: 32 };
  ports = null;
  runtime = {
    valuePath: ["value"],
    valueType: "number" as const,
    events: ["change"] as ("change")[],
  };
  fields = [
    number("value", translate("screen.field.value"), 30),
    number("min", translate("screen.field.min"), 0),
    number("max", translate("screen.field.max"), 100),
    number("step", translate("screen.field.step"), 1, { min: 0.01, step: 0.1 }),
    number("precision", translate("screen.field.precision"), 0, {
      min: 0,
      max: 4,
      step: 1,
    }),
    text("unit", translate("screen.field.unit"), "", { maxLength: 8 }),
    toggle("showValue", translate("form.slider.showValue"), true),
    toggle("showTooltip", translate("form.slider.tooltip"), true),
    color("activeColor", translate("form.slider.activeColor"), ""),
    color("trackColor", translate("form.slider.trackColor"), ""),
    color("color", translate("form.slider.valueColor"), ""),
  ];

  render({ node, values }) {
    const min = toNumber(values.min, 0);
    const maxRaw = toNumber(values.max, 100);
    const max = maxRaw > min ? maxRaw : min + 1;
    const step = Math.max(0.01, toNumber(values.step, 1));
    const precision = clamp(Math.round(toNumber(values.precision, 0)), 0, 4);
    const value = clamp(toNumber(values.value, min), min, max);
    const unit = String(values.unit ?? "");
    const showValue = values.showValue !== false;
    const activeColor =
      typeof values.activeColor === "string" && values.activeColor
        ? values.activeColor
        : SCREEN_ACCENT;
    const trackColor =
      typeof values.trackColor === "string" && values.trackColor
        ? values.trackColor
        : SCREEN_TRACK;
    const textColor =
      typeof values.color === "string" && values.color
        ? values.color
        : SCREEN_TEXT;

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 4px",
        }}
      >
        <AntdWidgetProvider>
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              gap: 8,
              ...interactionStyle(),
            }}
          >
            <AntSlider
              style={{ flex: 1, minWidth: 0 }}
              styles={{
                root: { margin: 0 },
                track: { background: activeColor },
                rail: { background: trackColor },
                handle: { borderColor: activeColor },
              }}
              min={min}
              max={max}
              step={step}
              value={value}
              tooltip={
                values.showTooltip === false
                  ? { open: false }
                  : {
                      formatter: (next) => {
                        const numeric = toNumber(next, value);
                        return `${numeric.toFixed(precision)}${unit}`;
                      },
                    }
              }
              onChange={(next) => {
                const numeric = Array.isArray(next) ? next[0] : next;
                const clamped = clamp(toNumber(numeric, value), min, max);
                patchNodeValues(node, { value: clamped });
              }}
            />
            {showValue ? (
              <span
                style={{
                  flexShrink: 0,
                  minWidth: 32,
                  textAlign: "right",
                  fontSize: 13,
                  lineHeight: 1,
                  color: textColor,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {value.toFixed(precision)}
                {unit}
              </span>
            ) : null}
          </div>
        </AntdWidgetProvider>
      </div>
    );
  }
}

export { Slider };
export default Slider;
