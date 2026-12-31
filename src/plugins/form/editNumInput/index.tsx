import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { defaultPorts } from "/@/plugins/ports";
import { AttributeType } from "/@/components/attrs/core";
import {
  color,
  custom,
  number,
  toggle,
} from "/@/components/attrs/schema";
import EditNumInputAttr from "./editNumInput";
import editNumIcon from "./editNum.svg";

/** EditNumInput：组态相关类 */
class EditNumInput extends CommonComponentPlugin {
  id = "shape-editNumInput";
  name = translate("form.editNumInput");
  group = translate("plugins.form");
  icon = editNumIcon;
  size = { width: 80, height: 32 };
  ports = defaultPorts;
  runtime = { valuePath: ["numValue"], valueType: "number" as const };
  fields = [
    toggle("border", translate("digital.textBoxBorder"), true),
    toggle("fill", translate("digital.textBoxIsFill"), false),
    number("fontSize", translate("digital.textsize"), 18, {
      min: 12,
      max: 200,
    }),
    custom(
      "numValue",
      translate("digital.value"),
      AttributeType.NumberInput,
      ""
    ),
    color("color", translate("digital.textcolor"), "#000000"),
    color("background", translate("digital.textBoxFill"), "#ffffff"),
    number("maxinput", translate("common.input.max"), 50),
    number("mininput", translate("common.input.min"), 0),
  ];

  render({ node, values }) {
    return <EditNumInputAttr node={node} values={values as LooseObject} />;
  }
}

export { EditNumInput };
