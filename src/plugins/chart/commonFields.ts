import {
  type AttributeField,
  type AttributeValues,
  AttributeType,
} from "/@/components/attrs/core/types";
import {
  color,
  custom,
  legend,
  number,
  select,
  text,
  toggle,
} from "/@/components/attrs/schema";
import { translate } from "/@/utils/translate";
import { Location } from "/@/plugins/commonPlugins/location";
import {
  CHART_PALETTE,
  groupScatterPoints,
  parseHierarchy,
  parseNamedValues,
  parseSankey,
  parseScatterPoints,
  parseSeriesRows,
  parseThemeRiver,
  resolveItemColor,
} from "./chartData";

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

export interface ChartColorItem {
  name: string;
  color: string;
  /** 分项颜色映射键，缺省使用 name */
  key?: string;
}

export type ChartItemColorsResolver = (
  values: AttributeValues
) => ChartColorItem[];

export interface ChartDataItemStyleFieldsOptions {
  colorDefault?: string;
  fontColorDefault?: string;
  fontSizeDefault?: number;
  fontFamilyDefault?: string;
  showColor?: boolean;
  /** 提供后输出分项颜色字段 itemColors，按数据项分别设置颜色 */
  resolveItems?: ChartItemColorsResolver;
}

function itemPrimaryColor(values: AttributeValues): string {
  const raw = values.itemColor;
  return typeof raw === "string" && raw.trim() ? raw.trim() : CHART_PALETTE[0];
}

function resolveColorItems(
  values: AttributeValues,
  entries: { name: string; inlineColor?: string }[]
): ChartColorItem[] {
  const primary = itemPrimaryColor(values);
  return entries.map((entry, index) => ({
    name: entry.name,
    color: resolveItemColor(
      values.itemColors,
      entry.name,
      index,
      primary,
      entry.inlineColor
    ),
  }));
}

/** 名称-数值类数据（饼图、漏斗、柱状、象形柱）的分项颜色解析。 */
export function namedColorItems(values: AttributeValues): ChartColorItem[] {
  return resolveColorItems(
    values,
    parseNamedValues(values.items).map((item) => ({
      name: item.name,
      inlineColor: item.color,
    }))
  );
}

/** 折线图按系列名解析分项颜色。 */
export function seriesColorItems(values: AttributeValues): ChartColorItem[] {
  return resolveColorItems(
    values,
    parseSeriesRows(values.categories, values.rows).series.map((series) => ({
      name: series.name,
    }))
  );
}

/** 主题河流图按分类解析分项颜色。 */
export function themeRiverColorItems(values: AttributeValues): ChartColorItem[] {
  return resolveColorItems(
    values,
    parseThemeRiver(values.categories, values.rows).categories.map((name) => ({
      name,
    }))
  );
}

/** 散点图分项颜色：有系列名时按系列分组，否则按散点逐点列出。 */
export function scatterColorItems(values: AttributeValues): ChartColorItem[] {
  const points = parseScatterPoints(values.points);
  const hasSeries = points.some((point) => Boolean(point.series));
  if (hasSeries) {
    const groups = groupScatterPoints(points, translate("chart.scatter"));
    return resolveColorItems(
      values,
      groups.map(([name]) => ({ name }))
    );
  }
  const primary = itemPrimaryColor(values);
  return points.map((point, index) => {
    const label = `(${point.x}, ${point.y})`;
    return {
      name: label,
      key: String(index),
      color: resolveItemColor(values.itemColors, label, index, primary),
    };
  });
}

/** 桑基图按节点解析分项颜色。 */
export function sankeyColorItems(values: AttributeValues): ChartColorItem[] {
  return resolveColorItems(
    values,
    parseSankey(values.links).nodes.map((node) => ({ name: node.name }))
  );
}

/** 矩形树图 / 旭日图按顶层节点解析分项颜色（子节点继承顶层颜色）。 */
export function hierarchyColorItems(values: AttributeValues): ChartColorItem[] {
  return resolveColorItems(
    values,
    parseHierarchy(values.data).map((node) => ({ name: node.name }))
  );
}

/**
 * 数据项样式：数据项颜色、分项颜色（可选）、字体颜色、字号与字体。
 */
export function chartDataItemStyleFields(
  options: ChartDataItemStyleFieldsOptions = {}
): AttributeField[] {
  const fields: AttributeField[] = [];
  if (options.showColor !== false) {
    fields.push(
      color(
        "itemColor",
        translate("chart.field.itemColor"),
        options.colorDefault ?? CHART_PALETTE[0]
      )
    );
    if (options.resolveItems) {
      fields.push(
        custom(
          "itemColors",
          translate("chart.field.itemColors"),
          AttributeType.ItemColors,
          {},
          {
            description: translate("chart.field.itemColorsDesc"),
            props: { resolveItems: options.resolveItems },
          }
        )
      );
    }
  }
  fields.push(
    color(
      "itemFontColor",
      translate("chart.field.itemFontColor"),
      options.fontColorDefault ?? "black"
    ),
    number(
      "itemFontSize",
      translate("chart.field.itemFontSize"),
      options.fontSizeDefault ?? 12,
      { min: 6, max: 200 }
    ),
    select(
      "itemFontFamily",
      translate("chart.field.itemFontFamily"),
      options.fontFamilyDefault ?? "form.textbox.font.default",
      chartFontFamilyOptions
    )
  );
  return fields;
}

export interface ChartAxisFieldsOptions {
  bound?: boolean;
  showDefault?: boolean;
  colorDefault?: string;
  fontColorDefault?: string;
}

/** X / Y 坐标轴显示与文字样式字段，供带坐标轴的图表共用。 */
export function chartAxisFields(
  options: ChartAxisFieldsOptions = {}
): AttributeField[] {
  const showDefault = options.showDefault ?? true;
  const colorDefault = options.colorDefault ?? "black";
  const fontColorDefault = options.fontColorDefault ?? "black";
  const fields: AttributeField[] = [
    toggle("xAxisShow", translate("chart.field.xAxisShow"), showDefault),
    color("xAxisColor", translate("chart.field.xAxisColor"), colorDefault),
    color("xAxisFontColor", translate("chart.field.xAxisText"), fontColorDefault),
  ];
  if (options.bound !== false) {
    fields.push(
      toggle("xAxisBound", translate("chart.field.xAxisBound"), true)
    );
  }
  fields.push(
    toggle("yAxisShow", translate("chart.field.yAxisShow"), showDefault),
    color("yAxisColor", translate("chart.field.yAxisColor"), colorDefault),
    color("yAxisFontColor", translate("chart.field.yAxisText"), fontColorDefault)
  );
  if (options.bound !== false) {
    fields.push(
      toggle("yAxisBound", translate("chart.field.yAxisBound"), true)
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
  /** 是否输出独立的标签颜色字段；由数据项字体颜色统一控制时为 false */
  showColor?: boolean;
}

/** 图表标签公共字段。 */
export function chartLabelFields(
  options: ChartLabelFieldsOptions = {}
): AttributeField[] {
  const fields: AttributeField[] = [
    toggle(
      "isShow",
      translate("chart.field.labelVisible"),
      options.showDefault ?? true
    ),
  ];
  if (options.showColor !== false) {
    fields.push(
      color(
        "labelColor",
        translate("chart.field.labelColor"),
        options.colorDefault ?? "black"
      )
    );
  }
  if (options.showLineColor) {
    fields.push(
      color("labelLineColor", translate("chart.field.labelLine"), "black")
    );
  }
  fields.push(
    color(
      "labelBackgroundColor",
      translate("chart.field.labelBackground"),
      "transparent"
    )
  );
  return fields;
}

/** 图表单位字段。 */
export function chartUnitField(defaultValue = ""): AttributeField {
  return text("unit", translate("chart.field.unit"), defaultValue, { maxLength: 13 });
}
