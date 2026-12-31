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
  SCREEN_TEXT,
  isKnownStatusWord,
  resolveStatusTone,
  statusLabel,
  toneColor,
} from "../shared";
import statusTagIcon from "./statusTag.svg";

/** 状态标签：绑定状态词/布尔值后自动显示对应颜色与本地化文案 */
class ScreenStatusTag extends CommonComponentPlugin {
  id = "shape-screen-status-tag";
  name = translate("screen.statusTag");
  group = translate("plugins.screen");
  icon = statusTagIcon;
  size = { width: 120, height: 36 };
  runtime = { valuePath: ["text"], valueType: "string" as const };
  fields = [
    text("text", translate("screen.field.text"), translate("screen.status.normal"), {
      maxLength: 40,
    }),
    text("status", translate("screen.field.status"), "normal", { maxLength: 40 }),
    select("tone", translate("screen.field.tone"), "auto", [
      { value: "auto", labelKey: "screen.tone.auto" },
      { value: "ok", labelKey: "screen.tone.ok" },
      { value: "warn", labelKey: "screen.tone.warn" },
      { value: "danger", labelKey: "screen.tone.danger" },
      { value: "info", labelKey: "screen.tone.info" },
      { value: "idle", labelKey: "screen.tone.idle" },
    ]),
    toggle("dot", translate("screen.field.dot"), true),
    number("fontSize", translate("screen.field.fontSize"), 14, {
      min: 10,
      max: 60,
    }),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ values }) {
    const rawText = String(values.text ?? "").trim();
    const rawStatus = values.status;
    const toneKey =
      values.tone && values.tone !== "auto"
        ? values.tone
        : isKnownStatusWord(rawText)
          ? rawText
          : rawStatus;
    const tone = resolveStatusTone(toneKey);
    const accent =
      typeof values.color === "string" && values.color
        ? values.color
        : toneColor(tone);
    const label = rawText ? statusLabel(rawText) : statusLabel(rawStatus);
    const fontSize = numberValue(values.fontSize, 14);

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxSizing: "border-box",
          padding: "0 4px",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            maxWidth: "100%",
            padding: `${Math.max(2, fontSize * 0.25)}px ${Math.max(6, fontSize * 0.7)}px`,
            borderRadius: fontSize,
            border: `1px solid ${accent}`,
            background: "transparent",
            color: SCREEN_TEXT,
            fontSize,
            lineHeight: 1.4,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {values.dot !== false ? (
            <span
              style={{
                width: Math.max(6, fontSize * 0.45),
                height: Math.max(6, fontSize * 0.45),
                borderRadius: "50%",
                background: accent,
                flexShrink: 0,
              }}
            />
          ) : null}
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {label}
          </span>
        </span>
      </div>
    );
  }
}

function numberValue(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export { ScreenStatusTag };
export default ScreenStatusTag;
