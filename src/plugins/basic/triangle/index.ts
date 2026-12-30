import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { verticalPorts } from "/@/plugins/ports";
import triangleIcon from "./triangle.svg";

/** Triangle：组态相关类 */
class Triangle extends CommonComponentPlugin {
  id = "shape-triangle";
  name = translate("basic.triangle");
  group = translate("plugins.basic");
  icon = triangleIcon;
  size = { width: 80, height: 80 };
  nodeShape = "polygon";
  points = "0,0 30,0 15,-19";
  ports = verticalPorts;
}

export { Triangle };
