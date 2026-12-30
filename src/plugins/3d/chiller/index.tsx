import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { number, toggle } from "/@/components/attrs/schema";
import { ChillerView } from "./ChillerView";
import type { ChillerValues } from "./settings";
import chillerIcon from "./chiller.svg";
import { translate } from "/@/utils/translate";
import { VIEWPORT3D_CHILLER_SHAPE } from "/@/interface/viewport3d";
import {
  CHILLER_DEFAULT_VIEW,
  CHILLER_VIEW_LIMITS,
} from "/@/components/canvas3d/chillerModel";

const SHAPE = VIEWPORT3D_CHILLER_SHAPE;

/**
 * 冷水机组 3D 模型插件：内置程序化三维模型，不再需要填写模型地址。
 *
 * 三个主属性：开关（power）、报警（alarm）、故障（fault）。
 * 报警、故障与开关相互独立；显示状态优先级：报警 > 故障 > 开关决定的开/关。
 */
class Chiller extends CommonComponentPlugin<ChillerValues> {
  id = SHAPE;
  name = translate("chiller.name");
  group = translate("plugins.3d");
  version = "1.0.0";
  author = "lwdesgin";
  desc = translate("chiller.description");
  icon = chillerIcon;
  size = { width: 480, height: 320 };
  nodeAttrs = {
    body: {
      fill: "transparent",
      stroke: "none",
    },
  };
  fields = [
    toggle("power", translate("chiller.field.power"), false),
    toggle("alarm", translate("chiller.field.alarm"), false),
    toggle("fault", translate("chiller.field.fault"), false),
    toggle("autoRotate", translate("chiller.field.autoRotate"), false),
    number("modelScale", translate("chiller.field.scale"), 1, {
      min: 0.01,
      max: 100,
      precision: 2,
    }),
    number("viewYaw", translate("chiller.field.viewYaw"), CHILLER_DEFAULT_VIEW.yaw, {
      min: -CHILLER_VIEW_LIMITS.yaw,
      max: CHILLER_VIEW_LIMITS.yaw,
      step: 5,
      precision: 1,
    }),
    number(
      "viewPitch",
      translate("chiller.field.viewPitch"),
      CHILLER_DEFAULT_VIEW.pitch,
      {
        min: CHILLER_VIEW_LIMITS.pitch[0],
        max: CHILLER_VIEW_LIMITS.pitch[1],
        step: 5,
        precision: 1,
      }
    ),
  ];

  render({ node, values }) {
    return <ChillerView values={values} node={node} />;
  }
}

export { Chiller };
export type {
  ChillerValues,
  ChillerSettings,
  ChillerStatus,
  ChillerState,
} from "./settings";
