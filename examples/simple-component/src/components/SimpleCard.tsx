import {
  AttributeType,
  CommonComponentPlugin,
} from "lwdesgin";
import icon from "./simple-card.svg";

/**
 * 一个最小可用的组件。
 *
 * displayMetaData、真实节点元数据、属性面板和 shape 注册都由
 * CommonComponentPlugin 完成，开发者只需要关心组件长什么样，以及有哪些属性。
 */
export class SimpleCard extends CommonComponentPlugin {
  id = "simple-card";
  name = "简易卡片";
  group = "示例组件";
  icon = icon;
  registered = true;
  visible = true;
  fields = [
    {
      key: "title",
      label: "标题",
      type: AttributeType.TextInput,
      defaultValue: "Hello LW Design",
    },
    {
      key: "color",
      label: "文字颜色",
      type: AttributeType.ColorInput,
      defaultValue: "#1677FF",
    },
    {
      key: "fontSize",
      label: "字号",
      type: AttributeType.NumberInput,
      defaultValue: 20,
    },
  ];

  render({ values }) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 10,
          background: "#ffffff",
          boxShadow: "0 6px 20px rgba(36, 76, 143, 0.16)",
          color: String(values.color),
          fontSize: Number(values.fontSize),
          fontWeight: 600,
          userSelect: "none",
        }}
      >
        {String(values.title)}
      </div>
    );
  }
}

export default SimpleCard;
