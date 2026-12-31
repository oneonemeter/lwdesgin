import type { CSSProperties } from "react";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { AttributeType } from "/@/components/attrs/core";
import { custom, select } from "/@/components/attrs/schema";
import imageIcon from "./image.svg";
import nullImage from "./nullImg.svg";

/** Image：组态相关类 */
class Image extends CommonComponentPlugin {
  id = "shape-img";
  name = translate("form.image");
  group = translate("plugins.form");
  icon = imageIcon;
  size = { width: 100, height: 100 };
  ports = null;
  runtime = { valuePath: ["url"], valueType: "string" as const };
  fields = [
    custom("url", translate("form.image.url"), AttributeType.Image, ""),
    select("style", translate("form.image.styleLabel"), "form.image.style.contain", [
      "form.image.style.tile",
      "form.image.style.scale",
      "form.image.style.contain",
      "form.image.style.original",
    ]),
  ];

  render({ values }) {
    const styleValue = values.style as string | undefined;
    const url = values.url as string | undefined;
    let imgStyle = "";
    if (styleValue != null) {
      if (styleValue === "form.image.style.scale") {
        imgStyle = "scale-down";
      } else if (styleValue === "form.image.style.tile") {
        imgStyle = "fill";
      } else if (styleValue === "form.image.style.contain") {
        imgStyle = "contain";
      }
    }

    return (
      <div
        style={{
          height: "100%",
          width: "100%",
        }}
      >
        <img
          style={{
            height: imgStyle === "" ? "" : "100%",
            width: imgStyle === "" ? "" : "100%",
            objectFit: imgStyle as CSSProperties["objectFit"],
            verticalAlign: "baseline",
          }}
          src={url || nullImage}
        />
      </div>
    );
  }
}

export { Image };
