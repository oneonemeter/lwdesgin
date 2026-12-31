import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { select, text, toggle } from "/@/components/attrs/schema";
import { SCREEN_TEXT_DIM } from "../shared";
import videoIcon from "./video.svg";

/** 视频播放：支持常见 mp4 / HLS（取决于浏览器）地址，运行时自动播放 */
class ScreenVideo extends CommonComponentPlugin {
  id = "shape-screen-video";
  name = translate("screen.video");
  group = translate("plugins.screen");
  icon = videoIcon;
  size = { width: 320, height: 180 };
  runtime = { valuePath: ["url"], valueType: "string" as const };
  fields = [
    text("url", translate("screen.field.url"), "", {
      maxLength: 1000,
      placeholder: "https://example.com/video.mp4",
    }),
    text("poster", translate("screen.video.poster"), "", { maxLength: 1000 }),
    toggle("controls", translate("screen.video.controls"), true),
    toggle("autoplay", translate("screen.video.autoplay"), true),
    toggle("loop", translate("screen.video.loop"), true),
    toggle("muted", translate("screen.video.muted"), true),
    select("fit", translate("screen.field.fit"), "cover", [
      { value: "cover", labelKey: "screen.video.fit.cover" },
      { value: "contain", labelKey: "screen.video.fit.contain" },
    ]),
  ];

  render({ values }) {
    const url = String(values.url ?? "").trim();
    const poster = String(values.poster ?? "").trim();
    const fit = values.fit === "contain" ? "contain" : "cover";
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          overflow: "hidden",
          background: "#000",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {url ? (
          <video
            key={url}
            src={url}
            poster={poster || undefined}
            controls={values.controls !== false}
            autoPlay={values.autoplay !== false}
            loop={values.loop !== false}
            muted={values.muted !== false}
            playsInline
            style={{ width: "100%", height: "100%", objectFit: fit }}
          />
        ) : (
          <span style={{ fontSize: 12, color: SCREEN_TEXT_DIM }}>
            {translate("screen.video.placeholder")}
          </span>
        )}
      </div>
    );
  }
}

export { ScreenVideo };
export default ScreenVideo;
