import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { custom, number, toggle } from "/@/components/attrs/schema";
import { AttributeType } from "/@/components/attrs/core";
import { Viewport3DView } from "./Viewport3DView";
import {
  VIEWPORT3D_DEFAULT_MAX_MODELS,
  VIEWPORT3D_MAX_MODELS_LIMIT,
  VIEWPORT3D_SHAPE,
  type Viewport3DValues,
} from "/@/interface/viewport3d";
import viewportIcon from "./viewport3d.svg";
import { translate } from "/@/utils/translate";

const SHAPE = VIEWPORT3D_SHAPE;

/**
 * 3D 视口组件：可拖入大屏页面的中间区域，内部独立渲染 3D 场景与模型。
 * 页面其余区域仍为普通 2D 组件，不会随视口视角一起倾斜。
 */
class Viewport3D extends CommonComponentPlugin<Viewport3DValues> {
  id = SHAPE;
  name = translate("viewport3d.name");
  group = translate("plugins.3d");
  order = 0;
  version = "1.0.0";
  author = "lwdesgin";
  desc = translate("viewport3d.description");
  icon = viewportIcon;
  size = { width: 760, height: 560 };
  nodeAttrs = {
    body: {
      fill: "transparent",
      stroke: "none",
    },
  };
  fields = [
    custom(
      "models",
      translate("viewport3d.field.models"),
      AttributeType.SceneModels,
      []
    ),
    number(
      "maxModels",
      translate("viewport3d.field.maxModels"),
      VIEWPORT3D_DEFAULT_MAX_MODELS,
      {
        min: 1,
        max: VIEWPORT3D_MAX_MODELS_LIMIT,
        step: 1,
        precision: 0,
      }
    ),
    toggle("showGrid", translate("viewport3d.field.showGrid"), true),
    toggle("autoRotate", translate("viewport3d.field.autoRotate"), false),
  ];

  render({ node, values }) {
    return <Viewport3DView values={values} node={node} />;
  }
}

export { Viewport3D };
export type {
  Viewport3DValues,
  Viewport3DModelItem,
  Viewport3DViewState,
} from "./settings";
