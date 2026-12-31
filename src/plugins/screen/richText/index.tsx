import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, select, textArea } from "/@/components/attrs/schema";
import { SCREEN_TEXT, sanitizeHtml, toNumber } from "../shared";
import richTextIcon from "./richText.svg";

/** 富文本：展示 HTML 片段，脚本与内联事件会被过滤 */
class ScreenRichText extends CommonComponentPlugin {
  id = "shape-screen-rich-text";
  name = translate("screen.richText");
  group = translate("plugins.screen");
  icon = richTextIcon;
  size = { width: 260, height: 120 };
  runtime = { valuePath: ["content"], valueType: "string" as const };
  fields = [
    textArea("content", translate("screen.field.content"), translate("screen.richText.defaultContent"), {
      maxLength: 8000,
    }),
    number("fontSize", translate("screen.field.fontSize"), 15, {
      min: 10,
      max: 72,
    }),
    number("lineHeight", translate("screen.field.lineHeight"), 1.6, {
      min: 1,
      max: 3,
      step: 0.1,
      precision: 1,
    }),
    select("align", translate("screen.field.align"), "left", [
      { value: "left", labelKey: "screen.align.left" },
      { value: "center", labelKey: "screen.align.center" },
      { value: "right", labelKey: "screen.align.right" },
    ]),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ values }) {
    const content = String(values.content ?? "");
    const fontSize = toNumber(values.fontSize, 15);
    const lineHeight = toNumber(values.lineHeight, 1.6);
    const align = String(values.align ?? "left");
    const color =
      typeof values.color === "string" && values.color ? values.color : SCREEN_TEXT;
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: 4,
          overflow: "auto",
          fontSize,
          lineHeight,
          color,
          textAlign: align as "left" | "center" | "right",
          wordBreak: "break-word",
        }}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
      />
    );
  }
}

export { ScreenRichText };
export default ScreenRichText;
