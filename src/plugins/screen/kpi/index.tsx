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
  SCREEN_PANEL_BORDER,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
  formatMetric,
  namedToneColor,
  toNumber,
} from "../shared";
import kpiIcon from "./kpi.svg";

/** 指标卡：标题 + 数值 + 单位，支持绑定数值变量 */
class ScreenKpi extends CommonComponentPlugin {
  id = "shape-screen-kpi";
  name = translate("screen.kpi");
  group = translate("plugins.screen");
  icon = kpiIcon;
  size = { width: 220, height: 110 };
  runtime = { valuePath: ["value"], valueType: "number" as const };
  fields = [
    text("title", translate("screen.field.title"), translate("screen.kpi.defaultTitle"), {
      maxLength: 60,
    }),
    number("value", translate("screen.field.value"), 0),
    text("prefix", translate("screen.field.prefix"), "", { maxLength: 12 }),
    text("unit", translate("screen.field.unit"), "", { maxLength: 12 }),
    number("precision", translate("screen.field.precision"), 0, {
      min: 0,
      max: 6,
      step: 1,
    }),
    toggle("thousand", translate("screen.field.thousand"), true),
    select("tone", translate("screen.field.tone"), "accent", [
      { value: "accent", labelKey: "screen.tone.accent" },
      { value: "ok", labelKey: "screen.tone.ok" },
      { value: "warn", labelKey: "screen.tone.warn" },
      { value: "danger", labelKey: "screen.tone.danger" },
      { value: "neutral", labelKey: "screen.tone.neutral" },
    ]),
    color("titleColor", translate("screen.field.titleColor"), ""),
    color("valueColor", translate("screen.field.valueColor"), ""),
    select("align", translate("screen.field.align"), "left", [
      { value: "left", labelKey: "screen.align.left" },
      { value: "center", labelKey: "screen.align.center" },
      { value: "right", labelKey: "screen.align.right" },
    ]),
    toggle("border", translate("screen.field.border"), true),
  ];

  render({ values }) {
    const title = String(values.title ?? "");
    const tone = namedToneColor(values.tone);
    const valueColor =
      typeof values.valueColor === "string" && values.valueColor
        ? values.valueColor
        : tone;
    const titleColor =
      typeof values.titleColor === "string" && values.titleColor
        ? values.titleColor
        : SCREEN_TEXT_DIM;
    const prefix = String(values.prefix ?? "");
    const unit = String(values.unit ?? "");
    const valueText = `${prefix}${formatMetric(
      values.value,
      toNumber(values.precision, 0),
      values.thousand !== false
    )}`;
    const align = String(values.align ?? "left");

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: "10px 14px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 4,
          border: values.border !== false ? `1px solid ${SCREEN_PANEL_BORDER}` : "none",
          borderRadius: 6,
          textAlign: align as "left" | "center" | "right",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            fontSize: 13,
            color: titleColor,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent:
              align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
            gap: 4,
            color: valueColor,
            lineHeight: 1.15,
          }}
        >
          <span
            style={{
              fontSize: 30,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            {valueText}
          </span>
          {unit ? (
            <span style={{ fontSize: 13, color: SCREEN_TEXT_DIM }}>{unit}</span>
          ) : null}
        </div>
      </div>
    );
  }
}

export { ScreenKpi };
export default ScreenKpi;
