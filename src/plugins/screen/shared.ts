import { translate } from "/@/utils/translate";
/** 大屏组件共用工具与主题颜色变量（中性回退值，设计态与运行时都可显示） */

// 默认回退色与基础组件保持一致（深灰文字 + 中性描边，不使用蓝色），
// 运行时由 Viewer 注入 --lw-screen-* 主题变量覆盖。
export const SCREEN_TEXT = "var(--lw-screen-text, #333333)";
export const SCREEN_TEXT_DIM = "var(--lw-screen-text-dim, #666666)";
export const SCREEN_ACCENT = "var(--lw-screen-accent, #333333)";
export const SCREEN_PANEL = "var(--lw-screen-panel, rgba(255, 255, 255, 0.9))";
export const SCREEN_PANEL_BORDER =
  "var(--lw-screen-panel-border, rgba(0, 0, 0, 0.16))";
export const SCREEN_FILL = "var(--lw-screen-fill, rgba(0, 0, 0, 0.06))";
export const SCREEN_OK = "var(--lw-screen-ok, #16a34a)";
export const SCREEN_WARN = "var(--lw-screen-warn, #d97706)";
export const SCREEN_DANGER = "var(--lw-screen-danger, #dc2626)";
export const SCREEN_TRACK = "var(--lw-screen-track, rgba(0, 0, 0, 0.1))";

/** 统一线条：所有大屏组件的边框与分隔线使用同一 1px 线宽 */
export const SCREEN_LINE_WIDTH = 1;
export const SCREEN_BORDER = `${SCREEN_LINE_WIDTH}px solid ${SCREEN_PANEL_BORDER}`;

export type StatusTone = "ok" | "warn" | "danger" | "info" | "idle";

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  if (typeof value === "boolean") return value ? 1 : 0;
  return fallback;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampPercent(value: unknown, max: unknown = 100): number {
  const maxValue = toNumber(max, 100);
  if (maxValue <= 0) return 0;
  return clamp((toNumber(value, 0) / maxValue) * 100, 0, 100);
}

/** 千分位 + 小数位格式化；非数字原样显示 */
export function formatMetric(
  value: unknown,
  precision = 0,
  thousand = true
): string {
  if (value == null || value === "") return "-";
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return String(value);
  const digits = clamp(Math.round(precision), 0, 6);
  const fixed = num.toFixed(digits);
  if (!thousand) return fixed;
  const [intPart, decimalPart] = fixed.split(".");
  const sign = intPart.startsWith("-") ? "-" : "";
  const digitsOnly = sign ? intPart.slice(1) : intPart;
  const grouped = digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${grouped}${decimalPart ? `.${decimalPart}` : ""}`;
}

function splitRowString(text: string): string[] {
  return text.split("|").map((cell) => cell.trim());
}

/**
 * 归一化表格行数据。
 * 支持：字符串（行用换行、列用 | 分隔，或 JSON）、二维数组、对象数组。
 */
export function parseTableRows(input: unknown): string[][] {
  if (input == null) return [];
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        return parseTableRows(JSON.parse(trimmed));
      } catch {
        // 非 JSON 时按文本行处理
      }
    }
    return trimmed
      .split(/\r?\n/)
      .filter((line) => line.trim() !== "")
      .map(splitRowString);
  }
  if (Array.isArray(input)) {
    return input.map((item) => {
      if (Array.isArray(item)) return item.map((cell) => String(cell ?? ""));
      if (item && typeof item === "object") {
        return Object.values(item as Record<string, unknown>).map((cell) =>
          String(cell ?? "")
        );
      }
      return splitRowString(String(item ?? ""));
    });
  }
  if (typeof input === "object") {
    return Object.entries(input as Record<string, unknown>).map(([key, value]) => [
      key,
      String(value ?? ""),
    ]);
  }
  return [[String(input)]];
}

/** 状态词归一化为视觉语义 */
export function resolveStatusTone(status: unknown): StatusTone {
  if (typeof status === "boolean") return status ? "ok" : "idle";
  const normalized = String(status ?? "").trim().toLowerCase();
  if (
    ["ok", "normal", "running", "run", "open", "on", "success", "online", "true", "1"].includes(
      normalized
    )
  ) {
    return "ok";
  }
  if (["warning", "warn", "alert"].includes(normalized)) return "warn";
  if (
    ["alarm", "error", "danger", "fault", "critical", "false", "0"].includes(normalized)
  ) {
    return "danger";
  }
  if (["stopped", "stop", "closed", "off", "offline", "idle"].includes(normalized)) {
    return "idle";
  }
  return "info";
}

export function toneColor(tone: StatusTone): string {
  switch (tone) {
    case "ok":
      return SCREEN_OK;
    case "warn":
      return SCREEN_WARN;
    case "danger":
      return SCREEN_DANGER;
    case "info":
      return SCREEN_ACCENT;
    default:
      return SCREEN_TEXT_DIM;
  }
}

/** 将组件内部产生的新值写回节点 values（双向绑定依赖 node:change:data） */
export function patchNodeValues(
  node: { getData?: () => LooseObject; setData?: (data: LooseObject) => void; data?: LooseObject },
  patch: Record<string, unknown>
): void {
  const data = (node.getData ? node.getData() : node.data) ?? {};
  const current = (data.values ?? {}) as Record<string, unknown>;
  node.setData?.({ values: { ...current, ...patch } });
}

/** 常见状态词（英文或布尔）归一化后用于显示本地化标签 */
const STATUS_WORDS = [
  "ok",
  "normal",
  "running",
  "open",
  "on",
  "success",
  "online",
  "true",
  "warning",
  "alert",
  "alarm",
  "error",
  "danger",
  "fault",
  "critical",
  "false",
  "stopped",
  "stop",
  "closed",
  "off",
  "offline",
  "idle",
];

export function isKnownStatusWord(value: unknown): boolean {
  return STATUS_WORDS.includes(String(value ?? "").trim().toLowerCase());
}

/** 状态词显示文本：已知词按语言包翻译，其余原样显示 */
export function statusLabel(value: unknown): string {
  const raw = String(value ?? "").trim();
  const normalized = raw.toLowerCase();
  if (STATUS_WORDS.includes(normalized)) {
    const key = `screen.status.${normalized}`;
    const label = translate(key);
    return label && label !== key ? label : raw;
  }
  return raw;
}

/** 语义色调 → 主题色（accent/ok/warn/danger/neutral） */
export function namedToneColor(name: unknown): string {
  const key = String(name ?? "accent");
  if (key === "accent") return SCREEN_ACCENT;
  if (key === "ok" || key === "warn" || key === "danger") return toneColor(key);
  return SCREEN_TEXT;
}

/** 去掉粘贴 HTML 中的脚本、内联事件与 javascript: 协议 */
export function sanitizeHtml(html: string): string {
  if (typeof DOMParser === "undefined") {
    return html.replace(/<script[\s\S]*?<\/script>/gi, "");
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc
    .querySelectorAll("script, iframe, object, embed, link, meta, base, form")
    .forEach((node) => node.remove());
  doc.querySelectorAll("*").forEach((element) => {
    Array.from(element.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (
        name.startsWith("on") ||
        ((name === "href" || name === "src" || name === "xlink:href") &&
          value.startsWith("javascript:"))
      ) {
        element.removeAttribute(attr.name);
      }
    });
  });
  return doc.body.innerHTML;
}

/** 生成仅包含字母数字的 CSS 动画名，避免节点 id 中的特殊字符破坏样式 */
export function animationName(prefix: string, nodeId: unknown): string {
  const safe = String(nodeId ?? "node").replace(/[^A-Za-z0-9_-]/g, "_");
  return `lw-${prefix}-${safe}`;
}
