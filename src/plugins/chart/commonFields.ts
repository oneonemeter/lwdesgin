import type { AttributeField } from "/@/components/attrs/core/types";
import {
  color,
  legend,
  number,
  select,
  text,
  toggle,
} from "/@/components/attrs/schema";
import { translate } from "/@/utils/translate";
import { Location } from "/@/plugins/commonPlugins/location";

/** 图表节点共用的透明背景。 */
export const chartNodeAttrs = {
  body: {
    fill: "transparent",
  },
};

export interface ChartTitleFieldsOptions {
  label?: string;
  maxLength?: number;
  colorDefault?: string;
  directionDefault?: string;
}

/**
 * 图表标题相关字段。
 * 统一提供标题、标题颜色、标题位置和显示标题四个基础字段。
 */
export function chartTitleFields(
  defaultTitle: string,
  options: ChartTitleFieldsOptions = {}
): AttributeField[] {
  const fields: AttributeField[] = [
    text(
      "title",
      options.label ?? translate("chart.field.title"),
      defaultTitle,
      options.maxLength === undefined
        ? undefined
        : { maxLength: options.maxLength }
    ),
  ];
  fields.push(
    color("titleColor", translate("chart.field.titleColor"), options.colorDefault ?? "blue")
  );
  fields.push(
    select(
      "titleDirection",
      translate("chart.field.titlePosition"),
      options.directionDefault ?? "chart.position.left",
      ["chart.position.left", "chart.position.center", "chart.position.right"]
    )
  );
  fields.push(toggle("showTitle", translate("chart.field.titleVisible"), true));
  return fields;
}

export interface ChartTitleValues {
  title?: string;
  titleColor?: string;
  titleDirection?: string;
  showTitle?: boolean;
}

/** 生成 ECharts title 配置，所有基础图表共用同一套标题行为。 */
export function chartTitleOptions(values: ChartTitleValues) {
  return {
    show: values.showTitle !== false,
    text: values.title ?? "",
    left: Location(values.titleDirection),
    textStyle: {
      color: values.titleColor,
    },
  };
}

export interface ChartLegendFieldOptions {
  type: string;
  dataKey: string;
  value?: unknown[];
  label?: string;
  props?: Record<string, unknown>;
}

/** 图表数据项字段。默认值结构由这里统一维护，避免每个图表重复。 */
export function chartLegendField(
  options: ChartLegendFieldOptions
): AttributeField {
  return legend(
    "lengendsData",
    options.label ?? translate("general.data"),
    {
      value: options.value ?? [undefined],
      lengendList: [
        {
          name: translate("chart.legend.itemName", { index: 1 }),
          type: options.type,
          color: "#386db3",
          dataKey: options.dataKey,
        },
      ],
      saveDataArr: [[]],
    },
    options.props ? { props: options.props } : undefined
  );
}

export const chartFontFamilyOptions = [
  "form.textbox.font.default",
  "form.textbox.font.simsun",
  "form.textbox.font.simhei",
  "form.textbox.font.microsoftYaHei",
  "form.textbox.font.microsoftJhengHei",
  "form.textbox.font.nsimsun",
  "form.textbox.font.dfkaiSB",
  "form.textbox.font.fangsong",
  "form.textbox.font.kaiti",
];

/** 数据项文字样式：同时用于坐标轴数据项名称、数据标签和图例。 */
export function chartDataItemStyleFields(options: {
  fontFamilyDefault?: string;
  fontSizeDefault?: number;
  colorDefault?: string;
  showColor?: boolean;
} = {}): AttributeField[] {
  const fields: AttributeField[] = [
    select(
      "itemFontFamily",
      translate("chart.field.itemFontFamily"),
      options.fontFamilyDefault ?? "form.textbox.font.default",
      chartFontFamilyOptions
    ),
    number(
      "itemFontSize",
      translate("chart.field.itemFontSize"),
      options.fontSizeDefault ?? 12,
      { min: 6, max: 200 }
    ),
  ];
  if (options.showColor !== false) {
    fields.push(
      color(
        "itemColor",
        translate("chart.field.itemColor"),
        options.colorDefault ?? "black"
      )
    );
  }
  return fields;
}

export interface ChartLegendDisplayFieldsOptions {
  label?: string;
  showDefault?: boolean;
  showColor?: boolean;
  colorDefault?: string;
}

/** 图例显示相关字段。 */
export function chartLegendDisplayFields(
  options: ChartLegendDisplayFieldsOptions = {}
): AttributeField[] {
  const fields: AttributeField[] = [
    toggle(
      "lengendIsShow",
      options.label ?? translate("chart.field.legendVisible"),
      options.showDefault ?? true
    ),
  ];
  if (options.showColor !== false) {
    fields.push(
      color("lengendColor", translate("chart.field.legendText"), options.colorDefault ?? "black")
    );
  }
  return fields;
}

/** 图表提示框公共字段。 */
export function chartTooltipFields(): AttributeField[] {
  return [
    toggle("tooltipShow", translate("chart.field.tooltipVisible"), true),
    color("tooltipBackgroundColor", translate("chart.field.tooltipBackground"), "#ffffffff"),
    color("tooltipColor", translate("chart.field.tooltipText"), "black"),
  ];
}

export interface ChartLabelFieldsOptions {
  colorDefault?: string;
  showLineColor?: boolean;
  showDefault?: boolean;
}

/** 图表标签公共字段。 */
export function chartLabelFields(
  options: ChartLabelFieldsOptions = {}
): AttributeField[] {
  return [
    toggle(
      "isShow",
      translate("chart.field.labelVisible"),
      options.showDefault ?? true
    ),
    color("labelColor", translate("chart.field.labelColor"), options.colorDefault ?? "black"),
    ...(options.showLineColor
      ? [color("labelLineColor", translate("chart.field.labelLine"), "black")]
      : []),
    color("labelBackgroundColor", translate("chart.field.labelBackground"), "transparent"),
  ];
}

/** 图表单位字段。 */
export function chartUnitField(defaultValue = ""): AttributeField {
  return text("unit", translate("chart.field.unit"), defaultValue, { maxLength: 13 });
}
