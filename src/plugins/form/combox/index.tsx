import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { AttributeType } from "/@/components/attrs/core";
import { custom } from "/@/components/attrs/schema";
import { SelectCom } from "./combox";
import comboxIcon from "./combox.svg";

/** Combox：组态相关类 */
class Combox extends CommonComponentPlugin {
  id = "shape-combox";
  name = translate("form.combox");
  group = translate("plugins.form");
  icon = comboxIcon;
  size = { width: 120, height: 50 };
  ports = null;
  runtime = { valuePath: ["data", "value"], valueType: "any" as const };
  fields = [
    custom("data", translate("common.component.columnsTitle"), AttributeType.ArrTable, {
      value: 1,
      defaultItem: { name: translate("form.combox.option1"), underData: "1" },
      valueArr: [
        { name: translate("form.combox.option1"), underData: "1" },
        { name: translate("form.combox.option2"), underData: "2" },
        { name: translate("form.combox.option3"), underData: "3" },
      ],
      typeValue: "number",
      typeValueArr: ["number"],
    }),
  ];

  render({ node, values }) {
    const data = values.data as LooseObject;
    return (
      <SelectCom data={data} node={node} position={node.position()} />
    );
  }
}

export { Combox };
