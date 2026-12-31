import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { defaultPorts } from "/@/plugins/ports";
import {
  color,
  number,
  select,
  text,
  toggle,
  when,
} from "/@/components/attrs/schema";
import TextboxAttr from "./textbox";
import textIcon from "./text.svg";

/** TextBox：组态相关类 */
class TextBox extends CommonComponentPlugin {
  id = "shape-textbox";
  name = translate("form.textbox");
  group = translate("plugins.form");
  icon = textIcon;
  size = { width: 80, height: 30 };
  ports = defaultPorts;
  runtime = { valuePath: ["textValue"], valueType: "string" as const };
  fields = [
    toggle("disabled", translate("form.textbox.visible"), true),
    toggle("border", translate("digital.textBoxBorder"), false),
    toggle("fill", translate("digital.textBoxIsFill"), true),
    color("background", translate("digital.textBoxFill"), "#ffffff", {
      visibleWhen: when((values) => values.fill !== true),
    }),
    number("fontSize", translate("digital.textsize"), 18, {
      min: 12,
      max: 200,
    }),
    text("textValue", translate("form.btn.content"), translate("form.textbox.text"), {
      maxLength: 200,
    }),
    text("content", translate("digital.unit"), "", { maxLength: 100 }),
    color("color", translate("digital.textcolor"), "#000000"),
    select("fontFamily", translate("general.font"), "form.textbox.font.default", [
      "form.textbox.font.default",
      "form.textbox.font.simsun",
      "form.textbox.font.simhei",
      "form.textbox.font.microsoftYaHei",
      "form.textbox.font.microsoftJhengHei",
      "form.textbox.font.nsimsun",
      "form.textbox.font.dfkaiSB",
      "form.textbox.font.fangsong",
      "form.textbox.font.kaiti",
    ]),
    toggle("fontWeight", translate("form.textbox.bold"), false),
    select("align", translate("form.textbox.align"), "form.textbox.align.left", [
      "form.textbox.align.left",
      "form.textbox.align.center",
      "form.textbox.align.right",
    ]),
  ];

  render({ node, values }) {
    return <TextboxAttr node={node} values={values as LooseObject} />;
  }
}

export { TextBox };
