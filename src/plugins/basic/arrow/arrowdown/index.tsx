import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import arrowDownIcon from "../svg/arrowDown.svg";

/** ArrowDown：组态相关类 */
class ArrowDown extends CommonComponentPlugin {
  id = "shape-arrowDown";
  name = translate("basic.arrow");
  group = translate("plugins.basic");
  icon = arrowDownIcon;
  size = { width: 50, height: 70 };
  nodeShape = "path";
  nodeData = { cellId: "", editable: true };
  nodeAttrs = {
    body: {
      strokeWidth: 2,
      fill: "transparent",
      stroke: "#333333",
      refD: `M10.9,29 L10.9,1.5 C10.9,0.7 11.6,0 12.4,0 
                    L31.5,0 C32.3,0 33,0.7 33,1.5 L33,29 L33,28.1 L42.5,28.1 C43.3,28.1 
                    44,28.7 44,29.5 L24.2,60.6 C24.2,61.4 23.5,62 22.7,62 L22,62 C21.2,62 
                    20.5,61.4 20.5,60.6 L0,29.6 C0,28.8 0.7,28.2 1.5,28.2 L11,28.2`,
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

export { ArrowDown };
