import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { defaultPorts } from "/@/plugins/ports";
import { AttributeType } from "/@/components/attrs/core";
import { custom } from "/@/components/attrs/schema";
import { IndicatLight } from "./indicatorLight";
import { configInterface } from "/@/interface/indicatorLight";
import indicatorIcon from "./indicatorLight.svg";

/** IndicatorLight：组态相关类 */
class IndicatorLight extends CommonComponentPlugin {
  id = "shape-indicatorlight";
  name = translate("form.indicatorlight");
  group = translate("plugins.form");
  icon = indicatorIcon;
  size = { width: 50, height: 50 };
  ports = defaultPorts;
  runtime = { valuePath: ["pattern", "value"], valueType: "any" as const };
  fields = [
    custom("pattern", translate("common.component.columnsTitle"), AttributeType.IndicatorLight, {
      value: true,
      dataType: "boolean",
      currentPattern: "indicator.pattern.color",
      patternArr: ["indicator.pattern.color", "indicator.pattern.image"],
      labelData: [
        translate("indicator.state.off"),
        translate("indicator.state.on"),
      ],
      colorData: ["#ff0000", "#0037ff"],
      correspondingWords: ["", ""],
      shapes: {
        shapeArr: ["indicator.shape.circle", "indicator.shape.rectangle"],
        current: "indicator.shape.circle",
      },
      imgData: ["", ""],
      options: [false, true],
      bindingTypes: ["boolean", "number"],
    }),
  ];
  nodeAttrs = {
    body: {
      fill: "transparent",
    },
  };

  render({ node, graph, values }) {
    const cellView = graph?.findViewByCell(node.id) ?? null;
    const config: configInterface = {
      values: values as unknown as configInterface["values"],
      cellView,
      node,
    };
    return <IndicatLight config={config} />;
  }
}

export { IndicatorLight };
