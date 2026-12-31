import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, text, toggle } from "/@/components/attrs/schema";
import {
  SCREEN_ACCENT,
  SCREEN_PANEL_BORDER,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
} from "../shared";
import panelCardIcon from "./panelCard.svg";

/** 面板卡片：带标题栏的分组容器，背景仍由基础填充色控制 */
class ScreenPanelCard extends CommonComponentPlugin {
  id = "shape-screen-panel-card";
  name = translate("screen.panelCard");
  group = translate("plugins.screen");
  icon = panelCardIcon;
  size = { width: 360, height: 240 };
  fields = [
    text("title", translate("screen.field.title"), translate("screen.panelCard.defaultTitle"), {
      maxLength: 60,
    }),
    text("subtitle", translate("screen.field.subtitle"), "", { maxLength: 80 }),
    toggle("showHeader", translate("screen.field.showHeader"), true),
    toggle("border", translate("screen.field.border"), true),
    number("fontSize", translate("screen.field.fontSize"), 15, {
      min: 12,
      max: 40,
    }),
    color("accentColor", translate("screen.field.accentColor"), ""),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ values }) {
    const title = String(values.title ?? "");
    const subtitle = String(values.subtitle ?? "");
    const accent =
      typeof values.accentColor === "string" && values.accentColor
        ? values.accentColor
        : SCREEN_ACCENT;
    const textColor =
      typeof values.color === "string" && values.color ? values.color : SCREEN_TEXT;
    const fontSize = Number(values.fontSize) || 15;

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          borderRadius: 8,
          border: values.border !== false ? `1px solid ${SCREEN_PANEL_BORDER}` : "none",
          overflow: "hidden",
          background:
            "linear-gradient(180deg, rgba(47, 155, 255, 0.08), rgba(47, 155, 255, 0) 40%)",
        }}
      >
        {values.showHeader !== false ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 12px",
              borderBottom: `1px solid ${SCREEN_PANEL_BORDER}`,
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 3,
                height: fontSize,
                borderRadius: 2,
                background: accent,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize,
                fontWeight: 600,
                color: textColor,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </span>
            {subtitle ? (
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: Math.max(11, fontSize * 0.8),
                  color: SCREEN_TEXT_DIM,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {subtitle}
              </span>
            ) : null}
          </div>
        ) : null}
        <div style={{ flex: 1, minHeight: 0 }} />
      </div>
    );
  }
}

export { ScreenPanelCard };
export default ScreenPanelCard;
