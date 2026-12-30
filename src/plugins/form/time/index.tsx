import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number } from "/@/components/attrs/schema";
import { TimeNow } from "./time";
import clockIcon from "./clock.svg";

/** Time：组态相关类 */
class Time extends CommonComponentPlugin {
  id = "shape-time";
  name = translate("form.time");
  group = translate("plugins.form");
  icon = clockIcon;
  size = { width: 284, height: 35 };
  ports = null;
  fields = [
    number("fontSize", translate("digital.textsize"), 18, {
      min: 12,
      max: 200,
    }),
    color("fontColor", translate("digital.textcolor"), "#000000"),
  ];

  render({ values }) {
    const config = {
      fontSize: Number(values.fontSize ?? 12),
      fontColor: String(values.fontColor ?? "#000000"),
    };
    return <TimeNow values={config} />;
  }
}

export { Time };
