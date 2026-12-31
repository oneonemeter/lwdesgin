import type { CSSProperties } from "react";
import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, text, toggle } from "/@/components/attrs/schema";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import { SCREEN_TEXT, animationName, toNumber } from "../shared";
import marqueeIcon from "./marquee.svg";

interface MarqueeViewProps {
  node: Node;
  values: LooseObject;
}

function MarqueeView({ node, values }: MarqueeViewProps) {
  const runtime = isRuntimeMode();
  const content = String(values.text ?? "");
  const fontSize = Math.max(10, toNumber(values.fontSize, 18));
  const speed = Math.max(10, toNumber(values.speed, 80));
  const color =
    typeof values.color === "string" && values.color ? values.color : SCREEN_TEXT;
  const animated = runtime && values.animate !== false && content.length > 0;
  const name = animationName("marquee", node.id);
  const duration = Math.max(3, (content.length * fontSize * 0.95) / speed);

  const textStyle: CSSProperties = {
    fontSize,
    color,
    fontWeight: values.bold ? 700 : 400,
    whiteSpace: "nowrap",
    paddingRight: 48,
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        boxSizing: "border-box",
        padding: "0 8px",
      }}
    >
      {animated ? (
        <>
          <style>{`@keyframes ${name}{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
          <div
            style={{
              display: "flex",
              width: "max-content",
              animation: `${name} ${duration}s linear infinite`,
            }}
          >
            <span style={textStyle}>{content}</span>
            <span style={textStyle} aria-hidden>
              {content}
            </span>
          </div>
        </>
      ) : (
        <span
          style={{
            ...textStyle,
            paddingRight: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: "100%",
          }}
        >
          {content}
        </span>
      )}
    </div>
  );
}

/** 跑马灯：运行时无缝横向滚动，设计态静态展示 */
class ScreenMarquee extends CommonComponentPlugin {
  id = "shape-screen-marquee";
  name = translate("screen.marquee");
  group = translate("plugins.screen");
  icon = marqueeIcon;
  size = { width: 360, height: 40 };
  runtime = { valuePath: ["text"], valueType: "string" as const };
  fields = [
    text("text", translate("screen.field.text"), translate("screen.marquee.defaultText"), {
      maxLength: 500,
    }),
    number("fontSize", translate("screen.field.fontSize"), 18, {
      min: 10,
      max: 72,
    }),
    number("speed", translate("screen.field.speed"), 80, {
      min: 10,
      max: 600,
    }),
    color("color", translate("screen.field.color"), ""),
    toggle("bold", translate("screen.field.bold"), false),
    toggle("animate", translate("screen.field.animate"), true),
  ];

  render({ node, values }) {
    return <MarqueeView node={node} values={values as LooseObject} />;
  }
}

export { ScreenMarquee };
export default ScreenMarquee;
