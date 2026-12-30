
import { translate } from "/@/utils/translate";
/**
 * 结构未定的值 / 对象。
 * 旧代码里的 any 请换成这些类型：
 * - 调用处不再写 any
 * - 深层字段仍宽松，避免一次替换后整仓无法编译
 */
export type LooseValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | LooseObject
  | LooseObject[];

export interface LooseObject {
  // 属性结构同样未定；any 只保留在这一处。
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export type LooseArray = unknown[];

export type LooseFn = (...args: unknown[]) => unknown;

export function isLooseObject(value: unknown): value is LooseObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function asLooseObject(value: unknown): LooseObject {
  return isLooseObject(value) ? value : {};
}

export function errorMessage(err: unknown, fallback = translate("unknown.error")): string {
  if (err instanceof Error && err.message) return err.message;
  if (isLooseObject(err) && typeof err.message === "string") return err.message;
  if (typeof err === "string") return err;
  return fallback;
}
