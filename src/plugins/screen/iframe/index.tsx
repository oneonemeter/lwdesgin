import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { text, toggle } from "/@/components/attrs/schema";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import { SCREEN_PANEL_BORDER, SCREEN_TEXT_DIM } from "../shared";
import iframeIcon from "./iframe.svg";

/** 内嵌网页：设计态不拦截鼠标事件，运行时正常交互 */
class ScreenIframe extends CommonComponentPlugin {
  id = "shape-screen-iframe";
  name = translate("screen.iframe");
  group = translate("plugins.screen");
  icon = iframeIcon;
  size = { width: 360, height: 220 };
  runtime = { valuePath: ["url"], valueType: "string" as const };
  fields = [
    text("url", translate("screen.field.url"), "", {
      maxLength: 1000,
      placeholder: "https://example.com",
    }),
    toggle("border", translate("screen.field.border"), false),
  ];

  render({ values }) {
    const url = String(values.url ?? "").trim();
    const runtime = isRuntimeMode();
    const border =
      values.border !== false ? `1px solid ${SCREEN_PANEL_BORDER}` : "none";
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          border,
          borderRadius: 4,
          overflow: "hidden",
          background: url ? "#fff" : "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {url ? (
          <iframe
            src={url}
            title={url}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              pointerEvents: runtime ? "auto" : "none",
            }}
          />
        ) : (
          <span style={{ fontSize: 12, color: SCREEN_TEXT_DIM }}>
            {translate("screen.iframe.placeholder")}
          </span>
        )}
      </div>
    );
  }
}

export { ScreenIframe };
export default ScreenIframe;
