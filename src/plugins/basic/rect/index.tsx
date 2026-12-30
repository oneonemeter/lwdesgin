import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import rectangleIcon from "./rectangle.svg";

/** Rect：组态相关类 */
class Rect extends CommonComponentPlugin {
  id = "shape-rect";
  name = translate("basic.rect");
  group = translate("plugins.basic");
  icon = rectangleIcon;
  size = { width: 80, height: 60 };
  nodeShape = "rect";
  nodeAttrs = {
    body: {
      rx: 0,
      ry: 0,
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
  };
}

export { Rect };
