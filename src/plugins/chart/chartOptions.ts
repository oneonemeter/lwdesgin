import { translate } from "/@/utils/translate";
import { chartTitleOptions } from "./commonFields";
import { Location, Reverse } from "/@/plugins/commonPlugins/location";
import { getFontFamily } from "/@/utils/fontFamily";
import {
  CHART_PALETTE,
  groupScatterPoints,
  parseHierarchy,
  parseLabelList,
  parseMatrix,
  parseNamedValues,
  parseOhlc,
  parseSankey,
  parseScatterPoints,
  parseSeriesRows,
  parseThemeRiver,
  pickItemColorOverride,
  resolveItemColor,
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

function itemPrimary(values: ChartValues, fallback = CHART_PALETTE[0]): string {
  return str(values.itemColor, fallback);
}

function itemPalette(values: ChartValues): string[] {
  return [itemPrimary(values), ...CHART_PALETTE.slice(1)];
}

/** 数据项最终颜色：分项覆盖 > 数据内联颜色 > 主色/色板。 */
function itemColorOf(
  values: ChartValues,
  index: number,
  name?: string,
  inlineColor?: string
): string {
  return resolveItemColor(
    values.itemColors,
    name,
    index,
    itemPrimary(values),
    inlineColor
  );
}

function itemFontFamily(values: ChartValues) {
  return getFontFamily(values.itemFontFamily);
}

function itemFontSize(values: ChartValues, fallback = 12) {
  return num(values.itemFontSize, fallback);
}

/** 数据项文字样式（数据标签等）。 */
function itemTextStyle(values: ChartValues, fallbackColor = "black") {
  return {
    color: str(values.itemFontColor, fallbackColor),
    fontFamily: itemFontFamily(values),
    fontSize: itemFontSize(values),
  };
}

function axisVisible(values: ChartValues, axis: "x" | "y") {
  return values[`${axis}AxisShow`] !== false;
}

function axisBoundaryGap(values: ChartValues, axis: "x" | "y") {
  return values[`${axis}AxisBound`] ?? true;
}

/** 数值轴不支持布尔型留白，用百分比区间表达开关，避免 ECharts 告警与留白失效。 */
function valueBoundaryGap(enabled: unknown): [string, string] {
  return enabled === false ? ["0%", "0%"] : ["8%", "8%"];
}

/** 坐标轴文字样式：轴文字颜色 + 数据项字体与字号。 */
function axisTextStyle(
  values: ChartValues,
  axis: "x" | "y",
  fallbackColor = "black"
) {
  return {
    color: str(
      values[axis === "x" ? "xAxisFontColor" : "yAxisFontColor"],
      fallbackColor
    ),
    fontFamily: itemFontFamily(values),
    fontSize: itemFontSize(values),
  };
}

function axisLineOptions(
  values: ChartValues,
  axis: "x" | "y",
  fallbackColor = "black"
) {
  return {
    lineStyle: {
      color: str(
        values[axis === "x" ? "xAxisColor" : "yAxisColor"],
        fallbackColor
      ),
    },
  };
}

function categoryAxis(
  values: ChartValues,
  data: string[],
  axis: "x" | "y",
  forceBoundaryGap?: boolean
) {
  return {
    type: "category" as const,
    data,
    show: axisVisible(values, axis),
    boundaryGap: forceBoundaryGap ?? axisBoundaryGap(values, axis),
    axisLine: axisLineOptions(values, axis),
    axisTick: { show: false },
    axisLabel: axisTextStyle(values, axis),
    splitLine: { show: false },
  };
}

function valueAxis(values: ChartValues, axis: "x" | "y", name?: string) {
  return {
    type: "value" as const,
    show: axisVisible(values, axis),
    ...(name ? { name } : {}),
    nameTextStyle: axisTextStyle(values, axis),
    boundaryGap: valueBoundaryGap(axisBoundaryGap(values, axis)),
    axisLine: axisLineOptions(values, axis),
    axisTick: { show: false },
    axisLabel: axisTextStyle(values, axis),
    splitLine: { lineStyle: { color: SPLIT_LINE } },
  };
}

/** 散点图 / 气泡图选项。 */
export function buildScatterOption(values: ChartValues) {
  const points = parseScatterPoints(values.points);
  const baseSize = Math.max(2, num(values.symbolSize, 12));
  const fallbackName = translate("chart.scatter");
  const hasSeries = points.some((point) => Boolean(point.series));
  const groups = groupScatterPoints(points, fallbackName);
  const entries: [string, ScatterPoint[]][] = groups.length
    ? groups
    : [[fallbackName, []]];
  const unit = str(values.unit, "");
  const showTitle = values.showTitle !== false;

  return {
    color: itemPalette(values),
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) => {
      const data = Array.isArray(params.value) ? params.value : [];
      return `${params.marker ?? ""}${params.seriesName ?? fallbackName}<br/>${data[0] ?? ""}, ${data[1] ?? ""}${unit}`;
    }),
    legend: {
      show: entries.length > 1,
      top: 0,
      textStyle: itemTextStyle(values, AXIS_LABEL),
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
      show: axisVisible(values, "x"),
      name: str(values.xAxisName, ""),
      nameLocation: "middle" as const,
      nameGap: 28,
      nameTextStyle: axisTextStyle(values, "x", AXIS_LABEL),
      boundaryGap: valueBoundaryGap(axisBoundaryGap(values, "x")),
      scale: true,
      axisLine: axisLineOptions(values, "x"),
      axisTick: { show: false },
      axisLabel: axisTextStyle(values, "x"),
      splitLine: { lineStyle: { color: SPLIT_LINE } },
    },
    yAxis: {
      type: "value" as const,
      show: axisVisible(values, "y"),
      name: str(values.yAxisName, ""),
      nameLocation: "middle" as const,
      nameGap: 34,
      nameRotate: 90,
      nameTextStyle: axisTextStyle(values, "y", AXIS_LABEL),
      boundaryGap: valueBoundaryGap(axisBoundaryGap(values, "y")),
      scale: true,
      axisLine: axisLineOptions(values, "y"),
      axisTick: { show: false },
      axisLabel: axisTextStyle(values, "y"),
      splitLine: { lineStyle: { color: SPLIT_LINE } },
    },
    series: entries.map(([name, list], index) => ({
      name,
      type: "scatter" as const,
      symbolSize: baseSize,
      data: list.map((point, pointIndex) => ({
        value: [point.x, point.y],
        symbolSize: point.size ?? baseSize,
        // 无系列名时按散点序号逐点配色，有系列名时沿用系列颜色
        ...(hasSeries
          ? {}
          : { itemStyle: { color: itemColorOf(values, pointIndex) } }),
      })),
      itemStyle: { color: itemColorOf(values, index, name), opacity: 0.85 },
      label: {
        show: values.isShow === true,
        ...itemTextStyle(values),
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
  const unit = str(values.unit, "");
  const maxValue = items.reduce((max, item) => Math.max(max, item.value), 1);

  return {
    title: titleOf(values),
    tooltip: tooltipOf(values, "axis", (params) => {
      return `${params.marker ?? ""}${params.name ?? ""}: ${valueText(params.value)}${unit}`;
    }),
    grid: gridOption(values),
    xAxis: categoryAxis(
      values,
      items.map((item) => item.name),
      "x"
    ),
    yAxis: valueAxis(values, "y"),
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
        data: items.map((item, index) => ({
          value: item.value,
          itemStyle: { color: itemColorOf(values, index, item.name, item.color) },
        })),
        itemStyle: { color: itemPrimary(values) },
        label: {
          show: values.isShow !== false,
          ...itemTextStyle(values),
          position: "top" as const,
          formatter: `{c}${unit}`,
        },
      },
    ],
  };
}

/** 主题河流图选项。 */
export function buildThemeRiverOption(values: ChartValues) {
  const { data, categories } = parseThemeRiver(values.categories, values.rows);
  const showTitle = values.showTitle !== false;
  const showLegend = values.lengendIsShow !== false;
  const colors = categories.length
    ? categories.map((name, index) => itemColorOf(values, index, name))
    : itemPalette(values);

  return {
    color: colors,
    title: titleOf(values),
    legend: {
      show: showLegend,
      top: 0,
      textStyle: itemTextStyle(values, str(values.lengendColor, AXIS_LABEL)),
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
      axisLabel: itemTextStyle(values, AXIS_LABEL),
      splitLine: { show: false },
    },
    series: [
      {
        type: "themeRiver" as const,
        name: str(values.title, translate("chart.themeRiver")),
        data,
        label: {
          show: values.isShow !== false,
          ...itemTextStyle(values, str(values.labelColor, "#333333")),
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
    // 直角坐标系热力图依赖分类轴留白定位色块，关闭留白会导致图形错位甚至空白
    xAxis: categoryAxis(values, xLabels, "x", true),
    yAxis: categoryAxis(values, yLabels, "y", true),
    // ECharts 热力图必须挂载 visualMap 组件，关闭显示时保留组件并隐藏图例条
    visualMap: {
      show: showVisualMap,
      min: minValue,
      max: maxValue,
      calculable: false,
      orient: "horizontal" as const,
      left: "center" as const,
      bottom: 6,
      textStyle: { color: AXIS_LABEL, fontSize: 11 },
      inRange: { color: [lowColor, highColor] },
    },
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
          show: values.isShow === true,
          ...itemTextStyle(values),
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

/** 顶层节点仅在用户单独覆盖颜色时写入 itemStyle，保留 ECharts 默认的层级配色。 */
function colorizeHierarchyTopNodes(values: ChartValues, data: ReturnType<typeof parseHierarchy>) {
  return data.map((node, index) => {
    const override = pickItemColorOverride(
      values.itemColors,
      node.name,
      index
    );
    return override ? { ...node, itemStyle: { color: override } } : node;
  });
}

/** 矩形树图选项。 */
export function buildTreemapOption(values: ChartValues) {
  const data = colorizeHierarchyTopNodes(values, parseHierarchy(values.data));
  const showTitle = values.showTitle !== false;
  const unit = str(values.unit, "");

  return {
    color: itemPalette(values),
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
          ...itemTextStyle(values, str(values.labelColor, "#ffffff")),
          backgroundColor: str(values.labelBackgroundColor, "transparent"),
        },
      },
    ],
  };
}

/** 旭日图选项。 */
export function buildSunburstOption(values: ChartValues) {
  const data = colorizeHierarchyTopNodes(values, parseHierarchy(values.data));
  const unit = str(values.unit, "");

  return {
    color: itemPalette(values),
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
          ...itemTextStyle(values, str(values.labelColor, "#ffffff")),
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
    color: itemPalette(values),
    title: titleOf(values),
    tooltip: tooltipOf(values, "item"),
  };
  if (!links.length) {
    return { ...base, series: [] };
  }
  const data = nodes.map((node, index) => ({
    ...node,
    itemStyle: { color: itemColorOf(values, index, node.name) },
  }));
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
        data,
        links,
        label: {
          show: values.isShow !== false,
          ...itemTextStyle(values, str(values.labelColor, "#333333")),
          backgroundColor: str(values.labelBackgroundColor, "transparent"),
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
    xAxis: categoryAxis(values, dates, "x"),
    yAxis: { ...valueAxis(values, "y"), scale: true },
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
        label: {
          show: values.isShow === true,
          ...itemTextStyle(values),
        },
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
    itemStyle: { color: itemColorOf(values, index, item.name, item.color) },
  }));

  return {
    color: itemPalette(values),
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
      textStyle: itemTextStyle(values, str(values.lengendColor, "#333333")),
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
          ...itemTextStyle(values, str(values.labelColor, "#333333")),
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
      axisName: itemTextStyle(values, AXIS_LABEL),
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
    itemStyle: { color: itemColorOf(values, index, item.name, item.color) },
  }));

  return {
    color: itemPalette(values),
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
      textStyle: itemTextStyle(values, str(values.lengendColor, AXIS_LABEL)),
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
        label: {
          show: values.isShow !== false,
          position: "inside" as const,
          ...itemTextStyle(values, "#ffffff"),
          backgroundColor: str(values.labelBackgroundColor, "transparent"),
        },
        labelLine: {
          length: 10,
          lineStyle: { width: 1, type: "solid" as const },
        },
        itemStyle: { borderColor: "#fff", borderWidth: 1 },
        emphasis: { label: itemTextStyle(values, "#ffffff") },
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
  const fontFamily = itemFontFamily(values);
  const fontSize = itemFontSize(values);
  const textColor = str(values.itemFontColor, "black");
  const categoryLabel = { color: textColor, fontFamily, fontSize };
  const max = num(values.maxValue, 100);
  const splitLine = { lineStyle: { color: SPLIT_LINE } };
  const names = items.map((item) => item.name);
  const data = items.map((item, index) => ({
    name: item.name,
    value: item.value,
    itemStyle: { color: itemColorOf(values, index, item.name, item.color) },
    label: {
      color: textColor,
      fontFamily,
      fontSize,
      backgroundColor: str(values.labelBackgroundColor, "transparent"),
    },
  }));

  const barCategoryAxis = (showKey: string, colorKey: string, boundKey: string) => ({
    type: "category" as const,
    data: names,
    show: values[showKey] !== false,
    boundaryGap: values[boundKey] ?? true,
    axisLine: { lineStyle: { color: str(values[colorKey], "black") } },
    axisTick: { show: false },
    axisLabel: categoryLabel,
    splitLine: { show: false },
  });
  const barValueAxis = (
    showKey: string,
    colorKey: string,
    fontKey: string,
    boundKey: string
  ) => ({
    type: "value" as const,
    show: values[showKey] !== false,
    max,
    boundaryGap: valueBoundaryGap(values[boundKey]),
    axisLine: { lineStyle: { color: str(values[colorKey], "black") } },
    axisTick: { show: false },
    axisLabel: { color: str(values[fontKey], "black"), fontFamily, fontSize },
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
    color: itemPalette(values),
    title: titleOf(values),
    tooltip: tooltipOf(values, "item", (params) =>
      `${params.marker ?? ""}${params.name ?? ""} : ${valueText(params.value)}${unit}`
    ),
    grid: gridOption(values),
    xAxis: horizontal
      ? barValueAxis("xAxisShow", "xAxisColor", "xAxisFontColor", "xAxisBound")
      : barCategoryAxis("xAxisShow", "xAxisColor", "xAxisBound"),
    yAxis: horizontal
      ? barCategoryAxis("yAxisShow", "yAxisColor", "yAxisBound")
      : barValueAxis("yAxisShow", "yAxisColor", "yAxisFontColor", "yAxisBound"),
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
  const fontFamily = itemFontFamily(values);
  const fontSize = itemFontSize(values);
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
    color: itemPalette(values),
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
        color: str(values.itemFontColor, str(values.lengendColor, AXIS_LABEL)),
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
      boundaryGap: axisBoundaryGap(values, "x"),
      data: xLabels,
      show: axisVisible(values, "x"),
      axisLine: axisLineOptions(values, "x"),
      axisTick: { show: false },
      axisLabel: axisTextStyle(values, "x"),
      splitLine: { show: false },
    },
    yAxis: {
      type: "value" as const,
      show: axisVisible(values, "y"),
      boundaryGap: valueBoundaryGap(axisBoundaryGap(values, "y")),
      axisLine: axisLineOptions(values, "y"),
      axisTick: { show: false },
      axisLabel: axisTextStyle(values, "y"),
      splitLine: { lineStyle: { color: SPLIT_LINE } },
    },
    series: datasets.map((dataset, index) => {
      const seriesColor = itemColorOf(values, index, dataset.name);
      return {
        name: dataset.name,
        type: "line" as const,
        smooth: false,
        showSymbol: false,
        symbol: "circle",
        lineStyle: { color: seriesColor, width: 1.5 },
        itemStyle: { color: seriesColor },
        ...(areaStyle ? { areaStyle } : {}),
        data: dataset.values,
      };
    }),
  };
}
