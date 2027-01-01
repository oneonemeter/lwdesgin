import { Input } from "antd";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, text } from "/@/components/attrs/schema";
import style from "../textbox/index.module.less";
import buttonIcon from "./button.svg";
import { isRuntimeMode } from "/@/utils/runtimeMode";

/** Buttons：组态相关类 */
class Buttons extends CommonComponentPlugin {
  id = "shape-button";
  name = translate("form.button");
  group = translate("plugins.form");
  icon = buttonIcon;
  size = { width: 80, height: 40 };
  ports = null;
  runtime = { events: ["click"] as ("click")[] };
  fields = [
    text("content", translate("form.btn.content"), "btn"),
    color("fill", translate("digital.textBoxFill"), "#0066CC"),
    color("fontColor", translate("digital.textcolor"), "#fff"),
  ];

  render({ node, values }) {
    const { content, fill, fontColor } = values as {
      content?: string;
      fill?: string;
      fontColor?: string;
    };

    const textBoxInner = "buttonInner" + String(node.id);
    const inputInner = "btnInputInner" + String(node.id);
    const runtime = isRuntimeMode();

    const needFocus = () => {
      const thisInput = document.getElementById(inputInner);
      thisInput && thisInput.focus();
      const dom = document.getElementById(textBoxInner) as HTMLElement;
      dom.style.zIndex = "-1";
      node.data.moveable = false;
    };
    const inputBlur = () => {
      const dom = document.getElementById(textBoxInner) as HTMLElement;
      dom.style.zIndex = "1";
      node.data.moveable = true;
    };
    const editBtn = (e) => {
      node.setData({
        values: {
          content: e.target.value,
        },
      });
    };
    const enterBlur = (e) => {
      e.target.blur();
    };
    const mouseOver = () => {
      const dom = document.getElementById(textBoxInner) as HTMLElement;
      dom.style.cursor = "pointer";

      const divDom = document.getElementById(node.id) as HTMLElement;
      divDom.style.border = "1px solid #40a9ff";

      const inputDom = document.getElementById(inputInner);
      inputDom!.style.color = "#40a9ff";
    };
    const mouseOut = () => {
      const divDom = document.getElementById(node.id) as HTMLElement;
      divDom.style.background = fill || "";
      divDom.style.border = "1px solid transparent";

      const inputDom = document.getElementById(inputInner);
      inputDom!.style.color = fontColor || "";
    };

    return (
      <>
        <div
          id={textBoxInner}
          onDoubleClick={runtime ? undefined : needFocus}
          onMouseOver={mouseOver}
          onMouseOut={mouseOut}
          className={style.inner}
        ></div>
        <div
          style={{
            background: fill,
            width: "100%",
            height: "100%",
            textAlign: "center",
            borderRadius: "32px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1px solid transparent",
            position: "relative",
          }}
          id={node.id}
        >
          <Input
            type="text"
            id={inputInner}
            onChange={editBtn}
            defaultValue={content ? content : ""}
            onBlur={inputBlur}
            onPressEnter={enterBlur}
            readOnly={runtime}
            style={{
              color: fontColor ? fontColor : "black",
              border: "none",
              textAlign: "center",
              backgroundColor: "transparent",
              boxShadow: "none",
              pointerEvents: runtime ? "none" : "auto",
            }}
          />
        </div>
      </>
    );
  }
}

export { Buttons };
