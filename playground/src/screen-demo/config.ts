import { pluginManager } from "/@/plugin/manager";
import { createComponentValues } from "/@/components/attrs/schema/values";
import type { AppConfig } from "/@/options/appOptions";
import type {
  NodeRuntime,
  PageRuntime,
  RuntimeSourceConfig,
  RuntimeVariable,
} from "/@/runtime/types";

export type DemoTheme = "dark" | "light";
export type DemoLang = "zh-CN" | "en";

interface DemoPalette {
  bg: string;
  panel: string;
  title: string;
  text: string;
  textDim: string;
  axis: string;
  axisLabel: string;
  legend: string;
  tooltipBg: string;
  tooltipText: string;
  areaFill: string;
  series: string[];
}

/** 深色 / 亮色两套大屏配色，图表与组件按当前主题取色 */
const PALETTES: Record<DemoTheme, DemoPalette> = {
  dark: {
    bg: "#0b1220",
    panel: "rgba(17, 28, 46, 0.86)",
    title: "#f0fdfa",
    text: "#e2e8f0",
    textDim: "#94a3b8",
    axis: "#334155",
    axisLabel: "#94a3b8",
    legend: "#cbd5e1",
    tooltipBg: "#0f1b2d",
    tooltipText: "#e2e8f0",
    areaFill: "rgba(45, 212, 191, 0.22)",
    series: ["#2dd4bf", "#fbbf24", "#4ade80", "#f87171", "#a78bfa", "#fb923c"],
  },
  light: {
    bg: "#f0f0f0",
    panel: "rgba(255, 255, 255, 0.92)",
    title: "#0f172a",
    text: "#1f2937",
    textDim: "#64748b",
    axis: "#cbd5e1",
    axisLabel: "#475569",
    legend: "#334155",
    tooltipBg: "#ffffff",
    tooltipText: "#0f172a",
    areaFill: "rgba(15, 118, 110, 0.18)",
    series: ["#0f766e", "#b45309", "#15803d", "#b91c1c", "#6d28d9", "#c2410c"],
  },
};

/** 示例大屏文案：跟随设计器语言切换（中 / 英） */
const COPY = {
  "zh-CN": {
    title: "智慧供热监控大屏",
    subtitle: "换热站房 · 实时运行总览 · 开源运行时示例",
    kpiSupply: "供水温度",
    kpiReturn: "回水温度",
    kpiLoad: "实时负荷",
    kpiFlow: "瞬时流量",
    panelTrend: "运行趋势",
    panelTemp: "供回水温度",
    panelEnergy: "分项能耗对比",
    panelPump: "泵组与负荷",
    panelStatus: "设备运行状态",
    panelAlarm: "告警记录",
    panelNotice: "通知公告",
    live: "模拟数据源驱动",
    trendLoad: "负荷 (kW)",
    trendFlow: "流量 (m³/h)",
    tempSupply: "供水温度 (°C)",
    tempReturn: "回水温度 (°C)",
    pump1: "1# 循环泵",
    pump2: "2# 循环泵",
    loadRate: "负荷率",
    pressure: "管网压力",
    efficiency: "系统能效",
    alarmColumns: "时间|time|90\n设备|device|110\n等级|level|60|center\n描述|message",
    alarmRows:
      "10:24:05|1# 循环泵|警告|电流偏高\n10:21:48|板式换热器|提示|温差偏离设定值\n10:18:12|补水阀|提示|阀门开度已调整\n10:09:36|循环泵组|提示|切换至备用泵运行\n09:58:20|管网压力|警告|压力接近上限\n09:42:03|通信网关|正常|链路恢复",
    barItems: [
      { name: "供暖", value: 82 },
      { name: "制冷", value: 46 },
      { name: "照明", value: 63 },
      { name: "动力", value: 74 },
      { name: "其他", value: 38 },
    ],
    pieItems: [
      { name: "暖通", value: 34 },
      { name: "动力", value: 26 },
      { name: "照明", value: 22 },
      { name: "其他", value: 18 },
    ],
    notice:
      "系统运行正常：模拟数据每 2 秒刷新一次，点击右下角调试按钮可在线改变量观察联动效果。",
    loaded: "示例大屏已加载，运行时数据源已启动",
  },
  en: {
    title: "Smart Heating Station Monitor",
    subtitle: "Heat exchange station · Live operations overview · Open-source runtime demo",
    kpiSupply: "Supply Temp",
    kpiReturn: "Return Temp",
    kpiLoad: "Live Load",
    kpiFlow: "Instant Flow",
    panelTrend: "Operation Trend",
    panelTemp: "Supply & Return Temp",
    panelEnergy: "Energy by Area",
    panelPump: "Pumps & Load",
    panelStatus: "Equipment Status",
    panelAlarm: "Alarm Records",
    panelNotice: "Notices",
    live: "Simulated source",
    trendLoad: "Load (kW)",
    trendFlow: "Flow (m³/h)",
    tempSupply: "Supply (°C)",
    tempReturn: "Return (°C)",
    pump1: "Circulation Pump 1",
    pump2: "Circulation Pump 2",
    loadRate: "Load Rate",
    pressure: "Network Pressure",
    efficiency: "System Efficiency",
    alarmColumns: "Time|time|80\nDevice|device|120\nLevel|level|70|center\nMessage|message",
    alarmRows:
      "10:24:05|Pump 1|Warning|Current too high\n10:21:48|Heat Exchanger|Info|Temp diff out of range\n10:18:12|Make-up Valve|Info|Valve opening adjusted\n10:09:36|Pump Group|Info|Switched to standby pump\n09:58:20|Network Pressure|Warning|Pressure near upper limit\n09:42:03|Gateway|Normal|Link restored",
    barItems: [
      { name: "Heating", value: 82 },
      { name: "Cooling", value: 46 },
      { name: "Lighting", value: 63 },
      { name: "Power", value: 74 },
      { name: "Other", value: 38 },
    ],
    pieItems: [
      { name: "HVAC", value: 34 },
      { name: "Power", value: 26 },
      { name: "Lighting", value: 22 },
      { name: "Other", value: 18 },
    ],
    notice:
      "System healthy: simulated data refreshes every 2 seconds. Use the debug button at bottom-right to change variables and watch bindings react.",
    loaded: "Demo screen loaded. Runtime data sources started.",
  },
} as const;

const TIME_AXIS = [
  "08:00",
  "10:00",
  "12:00",
  "14:00",
  "16:00",
  "18:00",
  "20:00",
  "22:00",
];

/** 构造 X6 节点 JSON：从插件字段生成完整默认值，再覆盖示例所需字段 */
function makeNode(
  shape: string,
  x: number,
  y: number,
  width: number,
  height: number,
  overrides: Record<string, unknown>,
  runtime?: NodeRuntime
) {
  const plugin = pluginManager.get(shape) as
    | { getResolvedFields?: () => Parameters<typeof createComponentValues>[0] }
    | undefined;
  const fields = plugin?.getResolvedFields?.() ?? [];
  const values = { ...createComponentValues(fields), ...overrides };
  const isChart = shape === "shape-line" || shape === "shape-bar" || shape === "shape-pie";
  return {
    shape,
    x,
    y,
    width,
    height,
    ...(isChart ? { attrs: { body: { fill: "transparent" } } } : {}),
    data: {
      values,
      ...(runtime ? { runtime } : {}),
    },
  };
}

/**
 * 构建“深色科技风三列监控大屏”示例配置。
 *
 * 全部使用现有内置组件：标题栏、时钟、指标卡、面板卡片、折线图、柱状图、
 * 饼图、环形/条形进度条、状态标签、滚动表格、跑马灯与富文本；运行时通过
 * simulate 数据源 + 变量绑定 + watcher 实现动态指标与状态联动。
 */
export function buildScreenDemoConfig(
  theme: DemoTheme,
  lang: DemoLang
): AppConfig {
  const palette = PALETTES[theme];
  const copy = COPY[lang];
  const s = palette.series;
  const nodes: LooseObject[] = [];

  // ---------- 背景面板（先加入画布，处于底层） ----------
  const panelCard = (
    x: number,
    y: number,
    width: number,
    height: number,
    title: string,
    subtitle = ""
  ) =>
    nodes.push(
      makeNode("shape-screen-panel-card", x, y, width, height, {
        title,
        subtitle,
        showHeader: true,
        border: true,
        fontSize: 16,
        accentColor: s[0],
        color: palette.text,
        baseFill: palette.panel,
      })
    );

  panelCard(20, 248, 452, 384, copy.panelTrend, copy.live);
  panelCard(488, 248, 908, 384, copy.panelTemp, copy.live);
  panelCard(488, 648, 908, 408, copy.panelEnergy);
  panelCard(20, 648, 452, 408, copy.panelPump);
  panelCard(1412, 248, 488, 396, copy.panelStatus, copy.live);
  panelCard(1412, 660, 488, 264, copy.panelAlarm);
  panelCard(1412, 940, 488, 116, copy.panelNotice);

  // ---------- 顶部标题与时钟 ----------
  nodes.push(
    makeNode("shape-screen-title-bar", 20, 14, 1880, 86, {
      title: copy.title,
      subtitle: copy.subtitle,
      align: "center",
      fontSize: 34,
      showAccent: true,
      accentColor: s[0],
      color: palette.title,
    })
  );
  nodes.push(
    makeNode("shape-screen-clock", 1616, 26, 272, 62, {
      mode: "clock",
      caption: "",
      showSeconds: true,
      showDate: true,
      target: "",
      fontSize: 24,
      color: palette.text,
    })
  );

  // ---------- 顶部指标卡（绑定运行时变量） ----------
  const kpi = (
    x: number,
    title: string,
    unit: string,
    precision: number,
    valueColor: string,
    expression: string,
    key: string
  ) =>
    nodes.push(
      makeNode(
        "shape-screen-kpi",
        x,
        112,
        458,
        120,
        {
          title,
          value: 0,
          prefix: "",
          unit,
          precision,
          thousand: true,
          tone: "accent",
          titleColor: palette.textDim,
          valueColor,
          align: "left",
          border: true,
          baseFill: palette.panel,
        },
        {
          bindings: [
            {
              id: `bind-${key}`,
              target: "value",
              expression,
              mode: "oneWay",
            },
          ],
        }
      )
    );

  kpi(20, copy.kpiSupply, "°C", 1, s[0], "round(supplyTemp, 1)", "supply");
  kpi(494, copy.kpiReturn, "°C", 1, s[1], "round(supplyTemp - 10 - flow / 10, 1)", "return");
  kpi(968, copy.kpiLoad, "kW", 0, s[2], "load", "load");
  kpi(1442, copy.kpiFlow, "m³/h", 1, s[4], "flow", "flow");

  // ---------- 折线图：运行趋势 ----------
  const lineBase = {
    title: "",
    titleColor: palette.title,
    titleDirection: "chart.position.left",
    showTitle: false,
    lengendIsShow: true,
    lengendColor: palette.legend,
    itemFontFamily: "form.textbox.font.default",
    itemFontSize: 11,
    itemColor: palette.legend,
    xAxisShow: true,
    xAxisColor: palette.axis,
    xAxisFontColor: palette.axisLabel,
    xAxisBound: false,
    yAxisShow: true,
    yAxisColor: palette.axis,
    yAxisFontColor: palette.axisLabel,
    yAxisBound: false,
    imgChoice: false,
    timeChoice: false,
    xAxisData: TIME_AXIS,
  };

  nodes.push(
    makeNode("shape-line", 32, 300, 428, 320, {
      ...lineBase,
      areaIsShow: true,
      areaColor: palette.areaFill,
      lengendsData: {
        value: [],
        lengendList: [
          { name: copy.trendLoad, type: "line", color: s[0], dataKey: "lengendsData" },
          { name: copy.trendFlow, type: "line", color: s[1], dataKey: "lengendsData" },
        ],
        saveDataArr: [
          [412, 438, 456, 470, 448, 492, 510, 468],
          [26, 29, 31, 33, 30, 35, 38, 32],
        ],
      },
    })
  );

  nodes.push(
    makeNode("shape-line", 500, 300, 884, 320, {
      ...lineBase,
      areaIsShow: false,
      areaColor: "transparent",
      lengendsData: {
        value: [],
        lengendList: [
          { name: copy.tempSupply, type: "line", color: s[3], dataKey: "lengendsData" },
          { name: copy.tempReturn, type: "line", color: s[0], dataKey: "lengendsData" },
        ],
        saveDataArr: [
          [78, 80, 81, 82, 84, 85, 83, 82],
          [66, 67, 68, 69, 70, 71, 69, 68],
        ],
      },
    })
  );

  // ---------- 柱状图：分项能耗 ----------
  nodes.push(
    makeNode("shape-bar", 500, 704, 424, 336, {
      title: "",
      titleColor: palette.title,
      showTitle: false,
      itemFontFamily: "form.textbox.font.default",
      itemFontSize: 12,
      itemColor: palette.text,
      xAxisShow: true,
      xAxisColor: palette.axis,
      xAxisFontColor: palette.axisLabel,
      xAxisBound: true,
      yAxisShow: true,
      yAxisColor: palette.axis,
      yAxisFontColor: palette.axisLabel,
      yAxisBound: false,
      direction: "chart.direction.top",
      markLineShow: false,
      markLineValue: 15,
      markLineColor: s[3],
      isShow: true,
      labelColor: palette.text,
      labelBackgroundColor: "transparent",
      tooltipShow: true,
      tooltipBackgroundColor: palette.tooltipBg,
      tooltipColor: palette.tooltipText,
      unit: "",
      showBackground: false,
      maxValue: 100,
      lengendsData: {
        value: copy.barItems.map((item) => item.value),
        lengendList: copy.barItems.map((item, index) => ({
          name: item.name,
          type: "bar",
          color: s[index % s.length],
          dataKey: "lengendsData",
        })),
        saveDataArr: [],
      },
    })
  );

  // ---------- 饼图：用能占比 ----------
  nodes.push(
    makeNode("shape-pie", 932, 704, 452, 336, {
      title: "",
      titleColor: palette.title,
      titleDirection: "chart.position.left",
      showTitle: false,
      lengendIsShow: true,
      lengendColor: palette.legend,
      lengendDirection: "chart.position.right",
      lengendDataType: "chart.dataDisplay.data",
      isShow: true,
      labelColor: palette.text,
      labelLineColor: palette.axis,
      labelBackgroundColor: "transparent",
      tooltipShow: true,
      tooltipBackgroundColor: palette.tooltipBg,
      tooltipColor: palette.tooltipText,
      showDataType: "chart.dataDisplay.data",
      unit: "",
      ringAttrs: 28,
      size: 48,
      xPosition: 44,
      yPosition: 52,
      nandingerShow: false,
      itemFontFamily: "form.textbox.font.default",
      itemFontSize: 12,
      itemColor: palette.legend,
      lengendsData: {
        value: copy.pieItems.map((item) => item.value),
        lengendList: copy.pieItems.map((item, index) => ({
          name: item.name,
          type: "pie",
          color: s[(index + 1) % s.length],
          dataKey: "lengendsData",
        })),
        saveDataArr: [],
      },
    })
  );

  // ---------- 左下面板：循环泵环形进度 + 负荷率 ----------
  const richText = (
    x: number,
    y: number,
    width: number,
    height: number,
    content: string,
    align: "left" | "center" | "right"
  ) =>
    nodes.push(
      makeNode("shape-screen-rich-text", x, y, width, height, {
        content,
        fontSize: 13,
        lineHeight: 1.4,
        align,
        color: palette.textDim,
      })
    );

  nodes.push(
    makeNode(
      "shape-screen-progress",
      62,
      730,
      170,
      170,
      {
        shapeType: "circle",
        value: 0,
        max: 100,
        precision: 0,
        unit: "%",
        showText: true,
        height: 10,
        barColor: s[0],
        trackColor: "",
      },
      {
        bindings: [
          { id: "bind-pumpA", target: "value", expression: "pumpA", mode: "oneWay" },
        ],
      }
    )
  );
  nodes.push(
    makeNode(
      "shape-screen-progress",
      260,
      730,
      170,
      170,
      {
        shapeType: "circle",
        value: 0,
        max: 100,
        precision: 0,
        unit: "%",
        showText: true,
        height: 10,
        barColor: s[1],
        trackColor: "",
      },
      {
        bindings: [
          { id: "bind-pumpB", target: "value", expression: "pumpB", mode: "oneWay" },
        ],
      }
    )
  );
  richText(62, 906, 170, 26, copy.pump1, "center");
  richText(260, 906, 170, 26, copy.pump2, "center");
  richText(44, 948, 404, 24, copy.loadRate, "left");
  nodes.push(
    makeNode(
      "shape-screen-progress",
      44,
      976,
      404,
      42,
      {
        shapeType: "line",
        value: 0,
        max: 100,
        precision: 0,
        unit: "%",
        showText: true,
        height: 10,
        barColor: s[2],
        trackColor: "",
      },
      {
        bindings: [
          {
            id: "bind-loadRate",
            target: "value",
            expression: "clamp(round((load - 300) / 2.4), 0, 100)",
            mode: "oneWay",
          },
        ],
      }
    )
  );

  // ---------- 右上面板：状态标签 + 条形进度 ----------
  const statusTag = (
    x: number,
    y: number,
    text: string,
    expression?: string
  ) =>
    nodes.push(
      makeNode(
        "shape-screen-status-tag",
        x,
        y,
        214,
        40,
        {
          text,
          status: "normal",
          tone: "auto",
          dot: true,
          fontSize: 14,
          color: "",
        },
        expression
          ? {
              bindings: [
                {
                  id: `bind-${text}-${x}-${y}`,
                  target: "value",
                  expression,
                  mode: "oneWay",
                },
              ],
            }
          : undefined
      )
    );

  statusTag(1432, 304, "stopped", 'pumpOn ? "running" : "stopped"');
  statusTag(1662, 304, "normal", "loadState");
  statusTag(1432, 358, "normal");
  statusTag(1662, 358, "warning");
  statusTag(1432, 412, "offline");
  statusTag(1662, 412, "alarm");

  richText(1432, 468, 448, 22, copy.pressure, "left");
  nodes.push(
    makeNode(
      "shape-screen-progress",
      1432,
      494,
      448,
      40,
      {
        shapeType: "line",
        value: 0,
        max: 1.6,
        precision: 2,
        unit: " MPa",
        showText: true,
        height: 8,
        barColor: s[1],
        trackColor: "",
      },
      {
        bindings: [
          { id: "bind-pressure", target: "value", expression: "pressure", mode: "oneWay" },
        ],
      }
    )
  );
  richText(1432, 550, 448, 22, copy.efficiency, "left");
  nodes.push(
    makeNode(
      "shape-screen-progress",
      1432,
      576,
      448,
      40,
      {
        shapeType: "line",
        value: 0,
        max: 100,
        precision: 0,
        unit: "%",
        showText: true,
        height: 8,
        barColor: s[2],
        trackColor: "",
      },
      {
        bindings: [
          {
            id: "bind-efficiency",
            target: "value",
            expression: "clamp(round(100 - load / 20), 0, 100)",
            mode: "oneWay",
          },
        ],
      }
    )
  );

  // ---------- 右中：告警滚动表格 ----------
  nodes.push(
    makeNode("shape-screen-data-table", 1424, 708, 464, 204, {
      columns: copy.alarmColumns,
      rows: copy.alarmRows,
      showHeader: true,
      autoScroll: true,
      stripe: true,
      rowHeight: 30,
      fontSize: 13,
      speed: 24,
      color: palette.text,
      headerColor: s[0],
    })
  );

  // ---------- 右下：公告跑马灯 ----------
  nodes.push(
    makeNode("shape-screen-marquee", 1424, 990, 464, 44, {
      text: copy.notice,
      fontSize: 15,
      speed: 65,
      color: s[1],
      bold: false,
      animate: true,
    })
  );

  // ---------- 运行时配置：变量 / 模拟数据源 / watcher / 页面事件 ----------
  const variables: RuntimeVariable[] = [
    { key: "supplyTemp", label: copy.kpiSupply, type: "number", initial: 80, scope: "page" },
    { key: "load", label: copy.kpiLoad, type: "number", initial: 420, scope: "page" },
    { key: "flow", label: copy.kpiFlow, type: "number", initial: 28, scope: "page" },
    { key: "pumpA", label: copy.pump1, type: "number", initial: 60, scope: "page" },
    { key: "pumpB", label: copy.pump2, type: "number", initial: 55, scope: "page" },
    { key: "pressure", label: copy.pressure, type: "number", initial: 1.1, scope: "page" },
    { key: "pumpOn", type: "boolean", initial: false, scope: "page" },
    { key: "loadState", type: "string", initial: "normal", scope: "page" },
  ];

  const sources: RuntimeSourceConfig[] = [
    {
      id: "sim-temp",
      type: "simulate",
      enabled: true,
      config: { intervalMs: 2000, pattern: "sine", min: 74, max: 86, period: 16 },
      mappings: [
        { sourceKey: "supply", variable: "supplyTemp", transform: "round($value, 1)" },
      ],
    },
    {
      id: "sim-load",
      type: "simulate",
      enabled: true,
      config: { intervalMs: 2000, pattern: "sine", min: 320, max: 520, period: 20 },
      mappings: [{ sourceKey: "load", variable: "load", transform: "round($value)" }],
    },
    {
      id: "sim-flow",
      type: "simulate",
      enabled: true,
      config: { intervalMs: 2500, pattern: "random", min: 20, max: 40 },
      mappings: [{ sourceKey: "flow", variable: "flow", transform: "round($value, 1)" }],
    },
    {
      id: "sim-pump",
      type: "simulate",
      enabled: true,
      config: { intervalMs: 1600, pattern: "sine", min: 30, max: 95, period: 12 },
      mappings: [
        { sourceKey: "pumpA", variable: "pumpA", transform: "round($value)" },
        { sourceKey: "pumpB", variable: "pumpB", transform: "round($value)" },
      ],
    },
    {
      id: "sim-pressure",
      type: "simulate",
      enabled: true,
      config: { intervalMs: 3000, pattern: "random", min: 0.85, max: 1.35 },
      mappings: [
        { sourceKey: "pressure", variable: "pressure", transform: "round($value, 2)" },
      ],
    },
    {
      id: "sim-toggle",
      type: "simulate",
      enabled: true,
      config: { intervalMs: 6000, pattern: "toggle" },
      mappings: [{ sourceKey: "pumpOn", variable: "pumpOn" }],
    },
  ];

  const runtime: PageRuntime = {
    variables,
    sources,
    watchers: [
      {
        id: "watch-load-high",
        variable: "load",
        condition: "load > 450",
        actions: [
          { id: "act-load-warning", type: "setVar", target: "loadState", value: "'warning'" },
        ],
      },
      {
        id: "watch-load-normal",
        variable: "load",
        condition: "load <= 450",
        actions: [
          { id: "act-load-normal", type: "setVar", target: "loadState", value: "'normal'" },
        ],
      },
    ],
    events: [
      {
        id: "page-loaded",
        type: "load",
        actions: [{ id: "act-loaded-toast", type: "message", text: copy.loaded }],
      },
    ],
    theme,
    fit: "contain",
  };

  return {
    uuid: "screen-demo",
    title: copy.title,
    version: "1.0.0",
    mode: 0,
    resolution: { type: 0, width: 1920, height: 1080 },
    options: {
      grid: { size: 10, visible: false },
      scroller: {
        enabled: true,
        background: {
          opacity: 1,
          color: palette.bg,
          size: { width: 1920, height: 1080 },
        },
      },
      carousel: { enabled: false, intervalMs: 5000 },
    },
    pages: [
      {
        title: copy.title,
        pageData: nodes,
        runtime,
      },
    ],
  };
}
