import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import circleIcon from "./circle.svg";

/** Circle：组态相关类 */
class Circle extends CommonComponentPlugin {
  id = "shape-circle";
  name = translate("basic.circle");
  group = translate("plugins.basic");
  icon = circleIcon;
  size = { width: 80, height: 80 };
  nodeShape = "circle";
  nodeAttrs = {
    body: {
      fill: "transparent",
      strokeWidth: 2,
    },
    text: {
      fill: "#333",
      fontSize: 13,
      textWrap: {
        text: "",
      },
    },
    "edit-text": {
      contenteditable: "false",
      class: "x6-edit-text",
      style: {
        width: "100%",
        textAlign: "center",
        fontSize: 12,
        color: "rgba(0,0,0,0.85)",
      },
    },
  };
}

export { Circle };
