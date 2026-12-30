import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import polygonIcon from "./polygon.svg";

class Polygon extends CommonComponentPlugin {
  id = "shape-polygon";
  name = translate("basic.polygon");
  group = translate("plugins.basic");
  icon = polygonIcon;
  size = { width: 80, height: 80 };
  nodeShape = "polygon";
  points = "15,0 42,0 57,15 42,30 15,30 0,15";
  nodeData = { editable: true, isPolygon: true };
}

export { Polygon };
