import { translate } from "/@/utils/translate";
import { chartTitleOptions } from "./commonFields";
import { Location, Reverse } from "/@/plugins/commonPlugins/location";
import { getFontFamily } from "/@/utils/fontFamily";
import {
  CHART_PALETTE,
  chartColor,
  parseHierarchy,
  parseLabelList,
  parseMatrix,
  parseNamedValues,
  parseOhlc,
  parseSankey,
  parseScatterPoints,
  parseSeriesRows,
  parseThemeRiver,
  type ScatterPoint,
} from "./chartData";

type ChartValues = LooseObject;

interface TooltipParam {
  name?: string;
  seriesName?: string;
  value?: unknown;
  marker?: string;
  percent?: number;
}

const AXIS_LINE = "#9ca3af";
const AXIS_LABEL = "#6b7280";
const SPLIT_LINE = "rgba(148,163,184,0.25)";

function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (value == null) return fallback;
  return String(value);
}

function num(value: unknown, fallback: number): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function valueText(value: unknown): string {
  if (Array.isArray(value)) return value.map((item) => String(item)).join(", ");
  if (value == null) return "";
  return String(value);
}

function titleOf(values: ChartValues) {
  return chartTitleOptions({
    title: str(values.title, ""),
    titleColor: str(values.titleColor, "#386db3"),
    titleDirection: str(values.titleDirection, "chart.position.center"),
    showTitle: values.showTitle !== false,
  });
}

function tooltipOf(
  values: ChartValues,
  trigger: "item" | "axis",
  formatter?: (params: TooltipParam) => string
) {
  return {
    show: values.tooltipShow !== false,
    trigger,
    backgroundColor: str(values.tooltipBackgroundColor, "#ffffff"),
    textStyle: { color: str(values.tooltipColor, "#333333") },
    ...(formatter ? { formatter: (params: TooltipParam) => formatter(params) } : {}),
  };
}

function labelStyle(values: ChartValues, defaultColor = "#333333") {
  return {
    show: values.isShow === true,
    color: str(values.labelColor, defaultColor),
    backgroundColor: str(values.labelBackgroundColor, "transparent"),
  };
}

function gridOption(values: ChartValues, extra: Record<string, unknown> = {}) {
  const showTitle = values.showTitle !== false;
  return {
    left: 16,
    right: 24,
    top: showTitle ? 56 : 24,
    bottom: 24,
    containLabel: true,
    ...extra,
  };
}

function categoryAxis(data: string[]) {
  return {
    type: "category" as const,
    data,
    axisLine: { lineStyle: { color: AXIS_LINE } },
    axisTick: { show: false },
    axisLabel: { color: AXIS_LABEL, fontSize: 11 },
    splitLine: { show: false },
  };
}

function valueAxis(name?: string) {
  return {
    type: "value" as const,
    ...(name ? { name } : {}),
    nameTextStyle: { color: AXIS_LABEL, fontSize: 11 },
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: AXIS_LABEL, fontSize: 11 },
    splitLine: { lineStyle: { color: SPLIT_LINE } },
  };
}

/** 散点图 / 气泡图选项。 */
export function buildScatterOption(values: ChartValues) {
  const points = parseScatterPoints(values.points);
  const baseSize = Math.max(2, num(values.symbolSize, 12));
  const fallbackName = translate("chart.scatter");
  const groups = new Map<string, ScatterPoint[]>();
  points.forEach((point) => {
    const key = point.series || fallbackName;
    const list = groups.get(key) ?? [];
    list.push(point);
    groups.set(key, list);
  });
  const entries: [string, ScatterPoint[]][] = groups.size
    ? Array.from(groups.entries())
    : [[fallbackName, []]];
  const unit = str(values.unit, "");
  const showTitle = values.showTitle !== false;

  return {
    color: CHART_PALETTE,
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) => {
      const data = Array.isArray(params.value) ? params.value : [];
      return `${params.marker ?? ""}${params.seriesName ?? fallbackName}<br/>${data[0] ?? ""}, ${data[1] ?? ""}${unit}`;
    }),
    legend: {
      show: entries.length > 1,
      top: 0,
      textStyle: { color: AXIS_LABEL, fontSize: 11 },
    },
    grid: {
      left: 32,
      right: 28,
      top: showTitle ? (entries.length > 1 ? 72 : 56) : 28,
      bottom: 36,
      containLabel: true,
    },
    xAxis: {
      type: "value" as const,
      name: str(values.xAxisName, ""),
      nameLocation: "middle" as const,
      nameGap: 28,
      nameTextStyle: { color: AXIS_LABEL, fontSize: 11 },
      scale: true,
      axisLine: { lineStyle: { color: AXIS_LINE } },
      axisTick: { show: false },
      axisLabel: { color: AXIS_LABEL, fontSize: 11 },
      splitLine: { lineStyle: { color: SPLIT_LINE } },
    },
    yAxis: {
      type: "value" as const,
      name: str(values.yAxisName, ""),
      nameLocation: "middle" as const,
      nameGap: 34,
      nameRotate: 90,
      nameTextStyle: { color: AXIS_LABEL, fontSize: 11 },
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: AXIS_LABEL, fontSize: 11 },
      splitLine: { lineStyle: { color: SPLIT_LINE } },
    },
    series: entries.map(([name, list], index) => ({
      name,
      type: "scatter" as const,
      symbolSize: baseSize,
      data: list.map((point) => ({
        value: [point.x, point.y],
        symbolSize: point.size ?? baseSize,
      })),
      itemStyle: { color: chartColor(index), opacity: 0.85 },
      label: {
        ...labelStyle(values),
        show: values.isShow === true,
        position: "top" as const,
      },
    })),
  };
}

/** 象形柱图选项。 */
export function buildPictorialBarOption(values: ChartValues) {
  const items = parseNamedValues(values.items);
  const symbol = str(values.symbol, "circle");
  const size = Math.max(4, num(values.symbolSize, 18));
  const color = str(values.itemColor, CHART_PALETTE[0]);
  const unit = str(values.unit, "");
  const maxValue = items.reduce((max, item) => Math.max(max, item.value), 1);

  return {
    title: titleOf(values),
    tooltip: tooltipOf(values, "axis", (params) => {
      return `${params.marker ?? ""}${params.name ?? ""}: ${valueText(params.value)}${unit}`;
    }),
    grid: gridOption(values),
    xAxis: categoryAxis(items.map((item) => item.name)),
    yAxis: valueAxis(),
    series: [
      {
        type: "pictorialBar" as const,
        name: str(values.title, translate("chart.pictorialBar")),
        symbol,
        symbolRepeat: "fixed" as const,
        symbolClip: true,
        symbolSize: size,
        symbolMargin: "20%",
        symbolBoundingData: maxValue,
        data: items.map((item) => ({ value: item.value })),
        itemStyle: { color },
        label: {
          ...labelStyle(values),
          position: "top" as const,
          formatter: `{c}${unit}`,
        },
      },
    ],
  };
}

/** 主题河流图选项。 */
export function buildThemeRiverOption(values: ChartValues) {
  const { data } = parseThemeRiver(values.categories, values.rows);
  const showTitle = values.showTitle !== false;
  const showLegend = values.lengendIsShow !== false;

  return {
    color: CHART_PALETTE,
    title: titleOf(values),
    legend: {
      show: showLegend,
      top: 0,
      textStyle: { color: str(values.lengendColor, AXIS_LABEL) },
    },
    tooltip: tooltipOf(values, "axis"),
    singleAxis: {
      type: "time" as const,
      top: showTitle ? 64 : 48,
      bottom: 44,
      left: 24,
      right: 24,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS_LINE } },
      axisLabel: { color: AXIS_LABEL, fontSize: 11 },
      splitLine: { show: false },
    },
    series: [
      {
        type: "themeRiver" as const,
        name: str(values.title, translate("chart.themeRiver")),
        data,
        label: {
          show: values.isShow !== false,
          color: str(values.labelColor, "#333333"),
          fontSize: 11,
        },
        itemStyle: { borderColor: "transparent" },
      },
    ],
  };
}

/** 热力图选项。 */
export function buildHeatmapOption(values: ChartValues) {
  const xLabels = parseLabelList(values.xLabels);
  const yLabels = parseLabelList(values.yLabels);
  const matrix = parseMatrix(values.matrix);
  const data: [number, number, number][] = [];
  yLabels.forEach((_, yIndex) => {
    xLabels.forEach((_, xIndex) => {
      const value = matrix[yIndex]?.[xIndex];
      if (value !== undefined && Number.isFinite(value)) {
        data.push([xIndex, yIndex, value]);
      }
    });
  });
  const numbers = data.map((item) => item[2]);
  const minValue = numbers.length ? Math.min(...numbers) : 0;
  const maxRaw = numbers.length ? Math.max(...numbers) : 1;
  const maxValue = maxRaw === minValue ? minValue + 1 : maxRaw;
  const showVisualMap = values.showVisualMap !== false;
  const unit = str(values.unit, "");
  const lowColor = str(values.lowColor, "#2563EB");
  const highColor = str(values.highColor, "#F97316");

  return {
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) => {
      const item = Array.isArray(params.value) ? params.value : [];
      const xLabel = xLabels[Number(item[0])] ?? "";
      const yLabel = yLabels[Number(item[1])] ?? "";
      return `${xLabel} · ${yLabel}<br/>${item[2] ?? ""}${unit}`;
    }),
    grid: gridOption(values, { bottom: showVisualMap ? 56 : 24 }),
    xAxis: {
      type: "category" as const,
      data: xLabels,
      axisLine: { lineStyle: { color: AXIS_LINE } },
      axisTick: { show: false },
      axisLabel: { color: AXIS_LABEL, fontSize: 11 },
      splitLine: { show: false },
    },
    yAxis: {
      type: "category" as const,
      data: yLabels,
      axisLine: { lineStyle: { color: AXIS_LINE } },
      axisTick: { show: false },
      axisLabel: { color: AXIS_LABEL, fontSize: 11 },
      splitLine: { show: false },
    },
    visualMap: showVisualMap
      ? {
          min: minValue,
          max: maxValue,
          calculable: false,
          orient: "horizontal" as const,
          left: "center" as const,
          bottom: 6,
          textStyle: { color: AXIS_LABEL, fontSize: 11 },
          inRange: { color: [lowColor, highColor] },
        }
      : undefined,
    series: [
      {
        type: "heatmap" as const,
        name: str(values.title, translate("chart.heatmap")),
        data,
        itemStyle: { borderColor: "transparent", borderWidth: 0 },
        emphasis: {
          itemStyle: { shadowBlur: 8, shadowColor: "rgba(0,0,0,0.35)" },
        },
        label: {
          ...labelStyle(values),
          formatter: (params: TooltipParam) => {
            const item = Array.isArray(params.value) ? params.value : [];
            const value = item[2];
            return value == null ? "" : `${value}${unit}`;
          },
        },
      },
    ],
  };
}

/** 矩形树图选项。 */
export function buildTreemapOption(values: ChartValues) {
  const data = parseHierarchy(values.data);
  const showTitle = values.showTitle !== false;
  const unit = str(values.unit, "");

  return {
    color: CHART_PALETTE,
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) => {
      return `${params.name ?? ""}<br/>${valueText(params.value)}${unit}`;
    }),
    series: [
      {
        type: "treemap" as const,
        name: str(values.title, translate("chart.treemap")),
        left: 8,
        right: 8,
        top: showTitle ? 48 : 8,
        bottom: 8,
        roam: false,
        breadcrumb: { show: false },
        data,
        itemStyle: {
          borderColor: "rgba(255,255,255,0.35)",
          borderWidth: 1,
          gapWidth: 2,
        },
        label: {
          show: values.isShow !== false,
          color: str(values.labelColor, "#ffffff"),
          backgroundColor: str(values.labelBackgroundColor, "transparent"),
          fontSize: 12,
        },
      },
    ],
  };
}

/** 旭日图选项。 */
export function buildSunburstOption(values: ChartValues) {
  const data = parseHierarchy(values.data);
  const unit = str(values.unit, "");

  return {
    color: CHART_PALETTE,
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) => {
      return `${params.name ?? ""}<br/>${valueText(params.value)}${unit}`;
    }),
    series: [
      {
        type: "sunburst" as const,
        name: str(values.title, translate("chart.sunburst")),
        data,
        radius: ["15%", "82%"],
        center: ["50%", "54%"],
        itemStyle: { borderColor: "rgba(255,255,255,0.35)", borderWidth: 1 },
        emphasis: { focus: "ancestor" as const },
        label: {
          show: values.isShow !== false,
          color: str(values.labelColor, "#ffffff"),
          fontSize: 11,
          minAngle: 8,
        },
      },
    ],
  };
}

/** 桑基图选项。 */
export function buildSankeyOption(values: ChartValues) {
  const { nodes, links } = parseSankey(values.links);
  const showTitle = values.showTitle !== false;
  const base = {
    color: CHART_PALETTE,
    title: titleOf(values),
    tooltip: tooltipOf(values, "item"),
  };
  if (!links.length) {
    return { ...base, series: [] };
  }
  return {
    ...base,
    series: [
      {
        type: "sankey" as const,
        name: str(values.title, translate("chart.sankey")),
        left: 12,
        right: 72,
        top: showTitle ? 48 : 12,
        bottom: 12,
        nodeWidth: 14,
        nodeGap: 12,
        nodeAlign: "justify" as const,
        emphasis: { focus: "adjacency" as const },
        data: nodes,
        links,
        label: {
          show: values.isShow !== false,
          color: str(values.labelColor, "#333333"),
          backgroundColor: str(values.labelBackgroundColor, "transparent"),
          fontSize: 12,
        },
        lineStyle: {
          color: "gradient" as const,
          curveness: 0.5,
          opacity: 0.35,
        },
        itemStyle: { borderWidth: 0 },
      },
    ],
  };
}

/** K 线图选项（默认红涨绿跌）。 */
export function buildCandlestickOption(values: ChartValues) {
  const { dates, values: ohlc } = parseOhlc(values.data);
  const upColor = str(values.upColor, "#EF4444");
  const downColor = str(values.downColor, "#16A34A");

  return {
    title: titleOf(values),
    tooltip: {
      ...tooltipOf(values, "axis"),
      axisPointer: { type: "cross" as const },
    },
    grid: gridOption(values),
    xAxis: categoryAxis(dates),
    yAxis: {
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: AXIS_LABEL, fontSize: 11 },
      splitLine: { lineStyle: { color: SPLIT_LINE } },
    },
    series: [
      {
        type: "candlestick" as const,
        name: str(values.title, translate("chart.candlestick")),
        data: ohlc,
        itemStyle: {
          color: upColor,
          color0: downColor,
          borderColor: upColor,
          borderColor0: downColor,
        },
        label: labelStyle(values),
      },
    ],
  };
}

/** 饼图选项。 */
export function buildPieOption(values: ChartValues) {
  const items = parseNamedValues(values.items);
  const unit = str(values.unit, "");
  const labelContent = str(values.lengendDataType, "chart.dataDisplay.item");
  const labelFormatter =
    labelContent === "chart.dataDisplay.item"
      ? "{b}"
      : labelContent === "chart.dataDisplay.percent"
        ? "{b} : {d} %"
        : "{b} : {c} " + unit;
  const tooltipPercent =
    str(values.showDataType, "chart.dataDisplay.data") === "chart.dataDisplay.percent";
  const labelShow = values.isShow !== false;
  const data = items.map((item, index) => ({
    name: item.name,
    value: item.value,
    itemStyle: { color: item.color ?? chartColor(index) },
  }));

  return {
    color: CHART_PALETTE,
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) =>
      tooltipPercent
        ? `${params.name ?? ""} : ${params.percent ?? 0} %`
        : `${params.name ?? ""} : ${valueText(params.value)}${unit}`
    ),
    legend: {
      show: values.lengendIsShow !== false,
      orient: "vertical" as const,
      left: Location(values.lengendDirection ?? "chart.position.right"),
      textStyle: { color: str(values.lengendColor, "#333333") },
    },
    series: [
      {
        name: str(values.title, translate("chart.pie")),
        type: "pie" as const,
        radius: [Math.max(0, num(values.ringAttrs, 0)), `${Math.max(1, num(values.size, 50))}%`],
        center: [`${num(values.xPosition, 50)}%`, `${num(values.yPosition, 50)}%`],
        ...(values.nandingerShow === true ? { roseType: "area" as const } : {}),
        label: {
          show: labelShow,
          color: str(values.labelColor, "#333333"),
          backgroundColor: str(values.labelBackgroundColor, "transparent"),
          formatter: labelFormatter,
        },
        labelLine: {
          show: labelShow,
          lineStyle: { color: str(values.labelLineColor, "#333333") },
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: "rgba(0, 0, 0, 0.5)",
          },
        },
        data,
      },
    ],
  };
}

/** 雷达图选项。 */
export function buildRadarOption(values: ChartValues) {
  const items = parseNamedValues(values.items);
  const base = {
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) => {
      const raw = Array.isArray(params.value) ? params.value : [];
      const lines = items
        .map((item, index) => `${item.name}: ${raw[index] ?? "-"}`)
        .join("<br/>");
      return `${params.marker ?? ""}${params.name ?? ""}<br/>${lines}`;
    }),
  };
  if (!items.length) {
    return { ...base, series: [] };
  }
  const maxValue = Math.max(1, num(values.maxValue, 100));
  const areaColor = str(values.areaColor, "blue");
  const name = str(values.title, translate("chart.radar"));
  return {
    ...base,
    radar: {
      indicator: items.map((item) => ({ name: item.name, max: maxValue })),
      axisName: { color: AXIS_LABEL, fontSize: 11 },
      axisLine: { lineStyle: { color: SPLIT_LINE } },
      splitLine: { lineStyle: { color: SPLIT_LINE } },
      splitArea: { show: false },
    },
    series: [
      {
        type: "radar" as const,
        name,
        data: [{ name, value: items.map((item) => item.value) }],
        symbol: "none",
        itemStyle: { color: areaColor },
        lineStyle: { color: areaColor },
        areaStyle: { color: areaColor },
      },
    ],
  };
}

/** 漏斗图选项。 */
export function buildFunnelOption(values: ChartValues) {
  const items = parseNamedValues(values.items);
  const unit = str(values.unit, "");
  const tooltipPercent =
    str(values.showDataType, "chart.dataDisplay.data") === "chart.dataDisplay.percent";
  const maxItemValue = items.reduce((max, item) => Math.max(max, item.value), 0);
  const data = items.map((item, index) => ({
    name: item.name,
    value: item.value,
    itemStyle: { color: item.color ?? chartColor(index) },
  }));

  return {
    color: CHART_PALETTE,
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) =>
      tooltipPercent
        ? `${params.name ?? ""} : ${params.percent ?? 0} %`
        : `${params.name ?? ""} : ${valueText(params.value)}${unit}`
    ),
    legend: {
      show: values.lengendIsShow === true,
      orient: "vertical" as const,
      left: "left" as const,
      textStyle: { color: str(values.lengendColor, AXIS_LABEL) },
    },
    series: [
      {
        type: "funnel" as const,
        name: str(values.title, translate("chart.funnelplot")),
        left: "10%",
        top: 60,
        bottom: 60,
        width: "80%",
        min: 0,
        max: maxItemValue > 0 ? maxItemValue : 100,
        minSize: "0%",
        maxSize: "100%",
        sort: "descending" as const,
        gap: 2,
        label: { show: true, position: "inside" as const },
        labelLine: {
          length: 10,
          lineStyle: { width: 1, type: "solid" as const },
        },
        itemStyle: { borderColor: "#fff", borderWidth: 1 },
        emphasis: { label: { fontSize: 20 } },
        data,
      },
    ],
  };
}

/** 柱状图 / 条形图选项。 */
export function buildBarOption(values: ChartValues) {
  const items = parseNamedValues(values.items);
  const unit = str(values.unit, "");
  const horizontal = Reverse(values.direction) === "left";
  const fontFamily = getFontFamily(values.itemFontFamily);
  const fontSize = num(values.itemFontSize, 12);
  const itemColor = str(values.itemColor, "black");
  const categoryLabel = { color: itemColor, fontFamily, fontSize };
  const max = num(values.maxValue, 100);
  const splitLine = { lineStyle: { color: SPLIT_LINE } };
  const names = items.map((item) => item.name);
  const data = items.map((item, index) => ({
    name: item.name,
    value: item.value,
    itemStyle: { color: item.color ?? chartColor(index) },
    label: {
      color: itemColor,
      fontFamily,
      fontSize,
      backgroundColor: str(values.labelBackgroundColor, "transparent"),
    },
  }));

  const categoryAxis = (showKey: string, colorKey: string, boundKey: string) => ({
    type: "category" as const,
    data: names,
    show: values[showKey] !== false,
    boundaryGap: values[boundKey] ?? true,
    axisLine: { lineStyle: { color: str(values[colorKey], "black") } },
    axisTick: { show: false },
    axisLabel: categoryLabel,
    splitLine: { show: false },
  });
  const valueAxis = (
    showKey: string,
    colorKey: string,
    fontKey: string,
    boundKey: string
  ) => ({
    type: "value" as const,
    show: values[showKey] !== false,
    max,
    boundaryGap: values[boundKey] ?? true,
    axisLine: { lineStyle: { color: str(values[colorKey], "black") } },
    axisTick: { show: false },
    axisLabel: { color: str(values[fontKey], "black"), fontSize: 11 },
    splitLine,
  });

  const markValue = num(values.markLineValue, 15);
  const markLine =
    values.markLineShow === true
      ? {
          silent: true,
          lineStyle: { color: str(values.markLineColor, "#FF00FF"), width: 1 },
          data: [horizontal ? { xAxis: markValue } : { yAxis: markValue }],
        }
      : undefined;

  return {
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) =>
      `${params.marker ?? ""}${params.name ?? ""} : ${valueText(params.value)}${unit}`
    ),
    grid: gridOption(values),
    xAxis: horizontal
      ? valueAxis("xAxisShow", "xAxisColor", "xAxisFontColor", "xAxisBound")
      : categoryAxis("xAxisShow", "xAxisColor", "xAxisBound"),
    yAxis: horizontal
      ? categoryAxis("yAxisShow", "yAxisColor", "yAxisBound")
      : valueAxis("yAxisShow", "yAxisColor", "yAxisFontColor", "yAxisBound"),
    series: [
      {
        type: "bar" as const,
        name: str(values.title, translate("chart.bar")),
        data,
        label: { show: values.isShow !== false, position: horizontal ? "right" : "top" },
        showBackground: values.showBackground !== false,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: "rgba(0, 0, 0, 0.5)",
          },
        },
        ...(markLine ? { markLine } : {}),
      },
    ],
  };
}

/** 折线图选项。 */
export function buildLineOption(values: ChartValues) {
  const { xLabels, series: datasets } = parseSeriesRows(values.categories, values.rows);
  const fontFamily = getFontFamily(values.itemFontFamily);
  const fontSize = num(values.itemFontSize, 12);
  const legendShow = values.lengendIsShow !== false;
  const showTitle = values.showTitle !== false;
  const gridTop = showTitle
    ? legendShow
      ? 78
      : 52
    : legendShow
      ? 44
      : 24;
  const areaColor = str(values.areaColor, "rgba(58,77,233,0.3)");
  const areaStyle =
    values.areaIsShow === true
      ? {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: areaColor },
              { offset: 1, color: areaColor },
            ],
          },
        }
      : undefined;

  return {
    color: CHART_PALETTE,
    title: titleOf(values),
    tooltip: {
      ...tooltipOf(values, "axis"),
      axisPointer: { type: "line" as const },
    },
    legend: {
      show: legendShow,
      top: 0,
      data: datasets.map((dataset) => dataset.name),
      textStyle: {
        color: str(values.lengendColor, AXIS_LABEL),
        fontFamily,
        fontSize,
      },
    },
    toolbox: {
      show: values.imgChoice === true,
      right: 8,
      feature: { saveAsImage: {} },
    },
    ...(values.timeChoice === true
      ? {
          dataZoom: [
            { type: "inside" as const },
            { type: "slider" as const, height: 14, bottom: 6 },
          ],
        }
      : {}),
    grid: {
      left: 48,
      right: 28,
      top: gridTop,
      bottom: values.timeChoice === true ? 44 : 32,
      containLabel: true,
    },
    xAxis: {
      type: "category" as const,
      boundaryGap: values.xAxisBound ?? true,
      data: xLabels,
      show: values.xAxisShow !== false,
      axisLine: { lineStyle: { color: str(values.xAxisColor, "black") } },
      axisTick: { show: false },
      axisLabel: {
        color: str(values.xAxisFontColor, "black"),
        fontFamily,
        fontSize,
      },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value" as const,
      show: values.yAxisShow !== false,
      boundaryGap: values.yAxisBound ?? true,
      axisLine: { lineStyle: { color: str(values.yAxisColor, "black") } },
      axisTick: { show: false },
      axisLabel: { color: str(values.yAxisFontColor, "black") },
      splitLine: { lineStyle: { color: SPLIT_LINE } },
    },
    series: datasets.map((dataset, index) => ({
      name: dataset.name,
      type: "line" as const,
      smooth: false,
      showSymbol: false,
      symbol: "circle",
      lineStyle: { color: chartColor(index), width: 1.5 },
      itemStyle: { color: chartColor(index) },
      ...(areaStyle ? { areaStyle } : {}),
      data: dataset.values,
    })),
  };
}
