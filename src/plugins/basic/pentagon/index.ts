import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import pentagonIcon from "./pentagon.svg";

/** Pentagon：组态相关类 */
class Pentagon extends CommonComponentPlugin {
  id = "shape-pentagon";
  name = translate("basic.Pentagon");
  group = translate("plugins.basic");
  icon = pentagonIcon;
  size = { width: 80, height: 80 };
  nodeShape = "polygon";
  points = "5,0 25,0 30,-15 15,-27 0,-15";
}

export { Pentagon };
