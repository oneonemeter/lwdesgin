import { Switch } from "antd";
import { translate } from "/@/utils/translate";
import { prefix } from "/@/utils/config";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { text, toggle } from "/@/components/attrs/schema";
import styles from "./index.module.less";
import switchIcon from "./switch.svg";
import { isRuntimeMode } from "/@/utils/runtimeMode";

/** Onoff：组态相关类 */
class Onoff extends CommonComponentPlugin {
  id = "shape-switch";
  name = translate("form.switch");
  group = translate("plugins.form");
  icon = switchIcon;
  size = { width: 50, height: 24 };
  ports = null;
  runtime = { valuePath: ["checked"], valueType: "boolean" as const };
  fields = [
    toggle("checked", translate("form.switch.control"), false),
    text(
      "checkedText",
      translate("form.switch.checkedText"),
      translate("form.switch.on"),
      { maxLength: 8 }
    ),
    text(
      "uncheckedText",
      translate("form.switch.uncheckedText"),
      translate("form.switch.off"),
      { maxLength: 8 }
    ),
    toggle("showText", translate("form.switch.showText"), true),
  ];

  render({ node, values }) {
    const checked = Boolean(values.checked);
    const size = node.size();
    node.size(size.width, 24);
    const inner = !isRuntimeMode() && location.href.includes(`${prefix}/editor`);
    const showText = values.showText !== false;
    const checkedText =
      typeof values.checkedText === "string"
        ? values.checkedText
        : translate("form.switch.on");
    const uncheckedText =
      typeof values.uncheckedText === "string"
        ? values.uncheckedText
        : translate("form.switch.off");
    return (
      <div>
        <div className={inner ? styles.inner : ""}></div>
        <Switch
          className={styles.switch}
          checked={checked}
          checkedChildren={showText ? checkedText : undefined}
          unCheckedChildren={showText ? uncheckedText : undefined}
          onChange={(nextChecked) => {
            node.setData({
              values: {
                checked: nextChecked,
              },
            });
          }}
        />
      </div>
    );
  }
}

export { Onoff };
