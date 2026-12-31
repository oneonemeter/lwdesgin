import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, select, text, toggle } from "/@/components/attrs/schema";
import { SCREEN_TEXT, SCREEN_TEXT_DIM, toNumber } from "../shared";
import clockIcon from "./clock.svg";

interface ClockViewProps {
  values: LooseObject;
}

function pad(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}

function ClockView({ values }: ClockViewProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const mode = String(values.mode ?? "clock");
  const fontSize = Math.max(12, toNumber(values.fontSize, 32));
  const color =
    typeof values.color === "string" && values.color ? values.color : SCREEN_TEXT;
  const caption = String(values.caption ?? "");
  const showSeconds = values.showSeconds !== false;
  const showDate = values.showDate !== false;

  let mainText: string;
  let subText = "";

  if (mode === "countdown") {
    const targetRaw = String(values.target ?? "").trim();
    const targetTime = targetRaw ? dayjs(targetRaw).valueOf() : NaN;
    if (!targetRaw || Number.isNaN(targetTime)) {
      mainText = showSeconds ? "00:00:00" : "00:00";
    } else {
      const diff = Math.max(0, Math.floor((targetTime - now) / 1000));
      const days = Math.floor(diff / 86400);
      const hours = Math.floor((diff % 86400) / 3600);
      const minutes = Math.floor((diff % 3600) / 60);
      const seconds = diff % 60;
      const dayPrefix =
        days > 0 ? `${translate("screen.clock.dayUnit", { days })} ` : "";
      mainText = showSeconds
        ? `${dayPrefix}${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
        : `${dayPrefix}${pad(hours)}:${pad(minutes)}`;
    }
    subText = targetRaw && !Number.isNaN(targetTime) ? targetRaw : "";
  } else {
    const current = dayjs(now);
    if (mode === "date") {
      mainText = current.format("YYYY-MM-DD");
    } else {
      mainText = current.format(showSeconds ? "HH:mm:ss" : "HH:mm");
      subText = showDate ? current.format("YYYY-MM-DD") : "";
    }
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        overflow: "hidden",
      }}
    >
      {caption ? (
        <div style={{ fontSize: Math.max(11, fontSize * 0.36), color: SCREEN_TEXT_DIM }}>
          {caption}
        </div>
      ) : null}
      <div
        style={{
          fontSize,
          fontWeight: 600,
          color,
          lineHeight: 1.15,
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
        }}
      >
        {mainText}
      </div>
      {subText ? (
        <div style={{ fontSize: Math.max(11, fontSize * 0.4), color: SCREEN_TEXT_DIM }}>
          {subText}
        </div>
      ) : null}
    </div>
  );
}

/** 时钟 / 日期 / 倒计时 */
class ScreenClock extends CommonComponentPlugin {
  id = "shape-screen-clock";
  name = translate("screen.clock");
  group = translate("plugins.screen");
  icon = clockIcon;
  size = { width: 200, height: 70 };
  fields = [
    select("mode", translate("screen.field.mode"), "clock", [
      { value: "clock", labelKey: "screen.clock.mode.clock" },
      { value: "date", labelKey: "screen.clock.mode.date" },
      { value: "countdown", labelKey: "screen.clock.mode.countdown" },
    ]),
    text("caption", translate("screen.field.caption"), "", { maxLength: 40 }),
    toggle("showSeconds", translate("screen.clock.showSeconds"), true),
    toggle("showDate", translate("screen.clock.showDate"), true),
    text("target", translate("screen.clock.target"), "", {
      maxLength: 40,
      placeholder: translate("screen.clock.targetPlaceholder"),
      visibleWhen: (values) => values.mode === "countdown",
    }),
    number("fontSize", translate("screen.field.fontSize"), 32, {
      min: 12,
      max: 120,
    }),
    color("color", translate("screen.field.color"), ""),
  ];

  render({ values }) {
    return <ClockView values={values as LooseObject} />;
  }
}

export { ScreenClock };
export default ScreenClock;
