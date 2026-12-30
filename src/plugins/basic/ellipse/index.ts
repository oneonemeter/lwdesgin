import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import ellipseIcon from "./ellipse.svg";

/** Ellipse：组态相关类 */
class Ellipse extends CommonComponentPlugin {
  id = "shape-ellipse";
  name = translate("basic.ellipse");
  group = translate("plugins.basic");
  icon = ellipseIcon;
  size = { width: 120, height: 80 };
  nodeShape = "ellipse";
}

export { Ellipse };
