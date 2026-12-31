import dayjs, { type Dayjs } from "dayjs";

export const DATE_FORMAT = "YYYY-MM-DD";
export const DATE_TIME_FORMAT = "YYYY-MM-DD HH:mm:ss";

/** 日期显示/解析格式：开启时间后带时分秒 */
export function resolveDateFormat(showTime: boolean): string {
  return showTime ? DATE_TIME_FORMAT : DATE_FORMAT;
}

/** 把配置文本解析为 dayjs；空值或非法文本返回 undefined，不抛错 */
export function parseDateText(text: unknown): Dayjs | undefined {
  const raw = String(text ?? "").trim();
  if (!raw) return undefined;
  const parsed = dayjs(raw);
  return parsed.isValid() ? parsed : undefined;
}

/** 把 dayjs 值格式化为配置字符串；空值返回空串 */
export function formatDateText(
  value: Dayjs | null | undefined,
  showTime: boolean
): string {
  if (!value || !value.isValid()) return "";
  return value.format(resolveDateFormat(showTime));
}

/** 单日期当前文本：优先使用绑定/选择后的 value */
export function readSingleDateText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * 范围当前文本：value 为数组时优先使用（运行时绑定或用户已选择），
 * 否则回退到设计期默认的 start / end 字段。
 */
export function readRangeDateText(
  value: unknown,
  start: unknown,
  end: unknown
): [string, string] {
  if (Array.isArray(value)) {
    return [String(value[0] ?? "").trim(), String(value[1] ?? "").trim()];
  }
  return [String(start ?? "").trim(), String(end ?? "").trim()];
}
