import type { UploadFile } from "antd/lib/upload/interface";
import { translate } from "/@/utils/translate";
import { prefix } from "/@/utils/config";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { AttributeType } from "/@/components/attrs/core";
import { custom } from "/@/components/attrs/schema";
import { Slide } from "./slide";
import slideIcon from "./slide.svg";

/** SlideShow：组态相关类 */
class SlideShow extends CommonComponentPlugin {
  id = "shape-slideshow";
  name = translate("form.slideshow");
  group = translate("plugins.form");
  icon = slideIcon;
  size = { width: 460, height: 240 };
  ports = null;
  fields = [
    custom(
      "fileList",
      translate("form.slideshow.images"),
      AttributeType.ImageList,
      [
        {
          uid: "a",
          url: `${prefix}/static/slideshow/slide1.png`,
          name: translate("form.slideshow.image1"),
        },
        {
          uid: "b",
          url: `${prefix}/static/slideshow/slide2.png`,
          name: translate("form.slideshow.image2"),
        },
        {
          uid: "c",
          url: `${prefix}/static/slideshow/slide3.png`,
          name: translate("form.slideshow.image3"),
        },
      ],
      {
        props: {
          fileNamePrefix: translate("general.image"),
          listType: "picture",
          maxCount: 10,
        },
      }
    ),
  ];

  render({ node, values }) {
    const slideGroup = (values.fileList as UploadFile[] | undefined) ?? [];
    return <Slide slideGroup={slideGroup} style={node.size()} node={node} />;
  }
}

export { SlideShow };
