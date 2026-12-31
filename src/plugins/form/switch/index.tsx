import { Switch } from "antd";
import { translate } from "/@/utils/translate";
import { prefix } from "/@/utils/config";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { toggle } from "/@/components/attrs/schema";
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
  fields = [toggle("checked", translate("form.switch.control"), false)];

  render({ node, values }) {
    const checked = Boolean(values.checked);
    const size = node.size();
    node.size(size.width, 24);
    const inner = !isRuntimeMode() && location.href.includes(`${prefix}/editor`);
    return (
      <div>
        <div className={inner ? styles.inner : ""}></div>
        <Switch
          className={styles.switch}
          checked={checked}
          checkedChildren={translate("form.switch.on")}
          unCheckedChildren={translate("form.switch.off")}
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
