import { DatePicker as AntDatePicker } from "antd";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  select,
  text,
  toggle,
  when,
} from "/@/components/attrs/schema";
import { patchNodeValues } from "../../screen/shared";
import { AntdWidgetProvider } from "../../antd/widgetTheme";
import { interactionStyle } from "../../antd/widgetRuntime";
import {
  formatDateText,
  parseDateText,
  readRangeDateText,
  readSingleDateText,
  resolveDateFormat,
} from "./dateValue";
import datePickerIcon from "./datePicker.svg";

type PickerSize = "small" | "middle" | "large";
type PickerVariant = "outlined" | "borderless" | "filled";

const SIZES: PickerSize[] = ["small", "middle", "large"];
const VARIANTS: PickerVariant[] = ["outlined", "borderless", "filled"];

/** 日期选择：支持单日期 / 日期范围与时间选择，运行时可绑定、可双向写回 */
class DatePicker extends CommonComponentPlugin {
  id = "shape-date-picker";
  name = translate("form.datePicker");
  group = translate("plugins.form");
  icon = datePickerIcon;
  size = { width: 260, height: 36 };
  ports = null;
  runtime = {
    valuePath: ["value"],
    valueType: "any" as const,
    events: ["change"] as ("change")[],
  };
  fields = [
    toggle("range", translate("form.datePicker.range"), true),
    toggle("showTime", translate("form.datePicker.showTime"), false),
    text(
      "placeholder",
      translate("form.datePicker.placeholder"),
      translate("form.datePicker.defaultPlaceholder"),
      {
        maxLength: 20,
        visibleWhen: when((values) => values.range !== true),
      }
    ),
    text(
      "startPlaceholder",
      translate("form.datePicker.startPlaceholder"),
      translate("form.datePicker.defaultStartPlaceholder"),
      {
        maxLength: 20,
        visibleWhen: when((values) => values.range === true),
      }
    ),
    text(
      "endPlaceholder",
      translate("form.datePicker.endPlaceholder"),
      translate("form.datePicker.defaultEndPlaceholder"),
      {
        maxLength: 20,
        visibleWhen: when((values) => values.range === true),
      }
    ),
    text("value", translate("form.datePicker.value"), "", {
      maxLength: 20,
      placeholder: "2026-12-31",
      visibleWhen: when((values) => values.range !== true),
    }),
    text("start", translate("form.datePicker.start"), "", {
      maxLength: 20,
      placeholder: "2026-12-01",
      visibleWhen: when((values) => values.range === true),
    }),
    text("end", translate("form.datePicker.end"), "", {
      maxLength: 20,
      placeholder: "2026-12-31",
      visibleWhen: when((values) => values.range === true),
    }),
    select("size", translate("screen.field.size"), "large", [
      { value: "small", labelKey: "screen.field.size.small" },
      { value: "middle", labelKey: "screen.field.size.middle" },
      { value: "large", labelKey: "screen.field.size.large" },
    ]),
    select("variant", translate("form.datePicker.variant"), "outlined", [
      { value: "outlined", labelKey: "form.datePicker.variant.outlined" },
      { value: "borderless", labelKey: "form.datePicker.variant.borderless" },
      { value: "filled", labelKey: "form.datePicker.variant.filled" },
    ]),
    toggle("allowClear", translate("form.datePicker.allowClear"), true),
    color("color", translate("screen.field.color"), ""),
    color("background", translate("form.datePicker.background"), ""),
  ];

  render({ node, values }) {
    const isRange = values.range !== false;
    const showTime = values.showTime === true;
    const format = resolveDateFormat(showTime);
    const size: PickerSize = SIZES.includes(values.size as PickerSize)
      ? (values.size as PickerSize)
      : "large";
    const variant: PickerVariant = VARIANTS.includes(values.variant as PickerVariant)
      ? (values.variant as PickerVariant)
      : "outlined";
    const allowClear = values.allowClear !== false;
    const textColor =
      typeof values.color === "string" && values.color ? values.color : undefined;
    const background =
      typeof values.background === "string" && values.background
        ? values.background
        : undefined;

    const placeholder =
      String(values.placeholder ?? "").trim() ||
      translate("form.datePicker.defaultPlaceholder");
    const startPlaceholder =
      String(values.startPlaceholder ?? "").trim() ||
      translate("form.datePicker.defaultStartPlaceholder");
    const endPlaceholder =
      String(values.endPlaceholder ?? "").trim() ||
      translate("form.datePicker.defaultEndPlaceholder");

    let content;
    if (isRange) {
      const [startText, endText] = readRangeDateText(
        values.value,
        values.start,
        values.end
      );
      const startDate = parseDateText(startText);
      const endDate = parseDateText(endText);
      content = (
        <AntDatePicker.RangePicker
          style={{ width: "100%" }}
          size={size}
          variant={variant}
          showTime={showTime}
          format={[format, format]}
          allowClear={allowClear}
          placeholder={[startPlaceholder, endPlaceholder]}
          value={
            startDate || endDate
              ? [startDate ?? null, endDate ?? null]
              : null
          }
          onChange={(dates) => {
            const nextStart = formatDateText(dates?.[0] ?? null, showTime);
            const nextEnd = formatDateText(dates?.[1] ?? null, showTime);
            patchNodeValues(node, {
              value: [nextStart, nextEnd],
              start: nextStart,
              end: nextEnd,
            });
          }}
        />
      );
    } else {
      const textValue = readSingleDateText(values.value);
      content = (
        <AntDatePicker
          style={{ width: "100%" }}
          size={size}
          variant={variant}
          showTime={showTime}
          format={format}
          allowClear={allowClear}
          placeholder={placeholder}
          value={parseDateText(textValue) ?? null}
          onChange={(date) => {
            patchNodeValues(node, { value: formatDateText(date, showTime) });
          }}
        />
      );
    }

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
        }}
      >
        <AntdWidgetProvider
          colorText={textColor}
          colorBgContainer={background}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              ...interactionStyle(),
            }}
          >
            {content}
          </div>
        </AntdWidgetProvider>
      </div>
    );
  }
}

export { DatePicker };
export default DatePicker;
