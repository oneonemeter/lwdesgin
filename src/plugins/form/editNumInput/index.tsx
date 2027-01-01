import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { defaultPorts } from "/@/plugins/ports";
import {
  AttributeType,
  type AttributeFieldDefinition,
} from "/@/components/attrs/core";
import {
  color,
  custom,
  number,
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

  private _resolvedNumFields?: AttributeFieldDefinition[];

  /** 边框与圆角统一由基础样式控制，默认保留黑色描边与圆角外观 */
  getResolvedFields(): AttributeFieldDefinition[] {
    if (!this._resolvedNumFields) {
      this._resolvedNumFields = super.getResolvedFields().map((field) => {
        if (field.key === "baseStroke") {
          return { ...field, defaultValue: "#000000" };
        }
        if (field.key === "baseRadius") {
          return { ...field, defaultValue: 6 };
        }
        return field;
      });
    }
    return this._resolvedNumFields;
  }

  render({ node, values }) {
    return <EditNumInputAttr node={node} values={values as LooseObject} />;
  }
}

export { EditNumInput };
