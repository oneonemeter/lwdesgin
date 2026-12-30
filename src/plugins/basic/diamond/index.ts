import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import diamondIcon from "./diamond.svg";

/** Diamond：组态相关类 */
class Diamond extends CommonComponentPlugin {
  id = "shape-diamond";
  name = translate("basic.diamond");
  group = translate("plugins.basic");
  icon = diamondIcon;
  size = { width: 80, height: 80 };
  nodeShape = "polygon";
  points = [
    { x: 0, y: 10 },
    { x: 10, y: 0 },
    { x: 20, y: 10 },
    { x: 10, y: 20 },
  ];
}

export { Diamond };
