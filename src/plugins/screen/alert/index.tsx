import { Alert } from "antd";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  number,
  select,
  text,
  textArea,
  toggle,
} from "/@/components/attrs/schema";
import { SCREEN_TEXT } from "../shared";
import { AntdWidgetProvider } from "../../antd/widgetTheme";
import { interactionStyle } from "../../antd/widgetRuntime";
import alertIcon from "./alert.svg";

type AlertType = "success" | "info" | "warning" | "error";

const TONE_TO_TYPE: Record<string, AlertType> = {
  info: "info",
  ok: "success",
  warn: "warning",
  danger: "error",
};

/** 警告提示：整条告警横幅，与状态标签互补，可绑定 message 动态更新 */
class ScreenAlert extends CommonComponentPlugin {
  id = "shape-screen-alert";
  name = translate("screen.alert");
  group = translate("plugins.screen");
  icon = alertIcon;
  size = { width: 420, height: 56 };
  ports = null;
  runtime = { valuePath: ["message"], valueType: "string" as const };
  fields = [
    select("tone", translate("screen.field.tone"), "info", [
      { value: "info", labelKey: "screen.tone.info" },
      { value: "ok", labelKey: "screen.tone.ok" },
      { value: "warn", labelKey: "screen.tone.warn" },
      { value: "danger", labelKey: "screen.tone.danger" },
    ]),
    text(
      "message",
      translate("screen.field.message"),
      translate("screen.alert.defaultMessage"),
      { maxLength: 60 }
    ),
    textArea("description", translate("screen.field.description"), "", {
      maxLength: 200,
    }),
    toggle("showIcon", translate("screen.alert.showIcon"), true),
    toggle("border", translate("screen.field.border"), true),
    number("fontSize", translate("screen.field.fontSize"), 14, {
      min: 12,
      max: 32,
      step: 1,
    }),
  ];

  render({ values }) {
    const type = TONE_TO_TYPE[String(values.tone ?? "info")] ?? "info";
    const message = String(values.message ?? "");
    const description = String(values.description ?? "").trim();
    const fontSizeRaw = Number(values.fontSize);
    const fontSize = Number.isFinite(fontSizeRaw)
      ? Math.min(32, Math.max(12, fontSizeRaw))
      : 14;
    const hasBorder = values.border !== false;

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        <AntdWidgetProvider fontSize={fontSize} colorText={SCREEN_TEXT}>
          <div style={{ width: "100%", height: "100%", ...interactionStyle() }}>
            <Alert
              style={{
                width: "100%",
                height: "100%",
                boxSizing: "border-box",
                borderRadius: 6,
                border: hasBorder ? undefined : "none",
                padding: "8px 12px",
                alignItems: description ? "flex-start" : "center",
                overflow: "hidden",
              }}
              type={type}
              title={message || " "}
              description={description || undefined}
              showIcon={values.showIcon !== false}
            />
          </div>
        </AntdWidgetProvider>
      </div>
    );
  }
}

export { ScreenAlert };
export default ScreenAlert;
