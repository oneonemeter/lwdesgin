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
  SCREEN_PANEL_BORDER,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
} from "../shared";
import titleBarIcon from "./titleBar.svg";

/** 标题栏：主标题 + 副标题 + 装饰线，绑定 title 可动态更新 */
class ScreenTitleBar extends CommonComponentPlugin {
  id = "shape-screen-title-bar";
  name = translate("screen.titleBar");
  group = translate("plugins.screen");
  icon = titleBarIcon;
  size = { width: 360, height: 56 };
  runtime = { valuePath: ["title"], valueType: "string" as const };
  fields = [
    text("title", translate("screen.field.title"), translate("screen.titleBar.defaultTitle"), {
      maxLength: 80,
    }),
    text("subtitle", translate("screen.field.subtitle"), "", { maxLength: 120 }),
    select("align", translate("screen.field.align"), "left", [
      { value: "left", labelKey: "screen.align.left" },
      { value: "center", labelKey: "screen.align.center" },
      { value: "right", labelKey: "screen.align.right" },
    ]),
    number("fontSize", translate("screen.field.fontSize"), 22, {
      min: 12,
      max: 72,
    }),
    toggle("showAccent", translate("screen.field.accent"), true),
    color("accentColor", translate("screen.field.accentColor"), ""),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ values }) {
    const title = String(values.title ?? "");
    const subtitle = String(values.subtitle ?? "");
    const align = String(values.align ?? "left");
    const fontSize = Number(values.fontSize) || 22;
    const accent =
      typeof values.accentColor === "string" && values.accentColor
        ? values.accentColor
        : SCREEN_ACCENT;
    const textColor =
      typeof values.color === "string" && values.color ? values.color : SCREEN_TEXT;

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 4,
          padding: "0 10px",
          textAlign: align as "left" | "center" | "right",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            justifyContent:
              align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
          }}
        >
          {values.showAccent !== false ? (
            <span
              style={{
                width: 4,
                height: fontSize,
                borderRadius: 2,
                background: `linear-gradient(180deg, ${accent}, transparent)`,
                flexShrink: 0,
              }}
            />
          ) : null}
          <span
            style={{
              fontSize,
              fontWeight: 700,
              color: textColor,
              letterSpacing: 1,
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </span>
        </div>
        {subtitle ? (
          <div
            style={{
              fontSize: Math.max(11, fontSize * 0.55),
              color: SCREEN_TEXT_DIM,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {subtitle}
          </div>
        ) : null}
        <div
          style={{
            height: 1,
            width: "100%",
            background: `linear-gradient(90deg, ${accent}, ${SCREEN_PANEL_BORDER} 60%, transparent)`,
          }}
        />
      </div>
    );
  }
}

export { ScreenTitleBar };
export default ScreenTitleBar;
