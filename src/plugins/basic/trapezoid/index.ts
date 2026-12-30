import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { verticalPorts } from "/@/plugins/ports";
import trapezoidIcon from "./trapezoid.svg";

/** Trapezoid：组态相关类 */
class Trapezoid extends CommonComponentPlugin {
  id = "shape-trapezoid";
  name = translate("basic.Trapezoid");
  group = translate("plugins.basic");
  icon = trapezoidIcon;
  size = { width: 80, height: 80 };
  nodeShape = "polygon";
  points = "10,0 20,0 25,10 5,10";
  ports = verticalPorts;
}

export { Trapezoid };
