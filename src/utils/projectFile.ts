import { cloneDeep } from "lodash";
import { defaultConfig, type AppConfig, type Page } from "/@/options/appOptions";
import { normalizePageRuntime } from "/@/runtime/normalize";

/** 工程文件的格式标识与版本，导入时用于识别 */
export const PROJECT_FILE_FORMAT = "lwdesgin-project";
export const PROJECT_FILE_VERSION = 1;

export interface ProjectFile {
  format: typeof PROJECT_FILE_FORMAT;
  version: number;
  exportedAt?: string;
  appConfig: AppConfig;
}

export type ParseProjectResult =
  | { ok: true; config: AppConfig }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : fallback;
}

function mergeOptions(raw: unknown, defaults: LooseObject): LooseObject {
  const source = isRecord(raw) ? raw : {};
  const defaultGrid = isRecord(defaults.grid) ? defaults.grid : {};
  const defaultScroller = isRecord(defaults.scroller) ? defaults.scroller : {};
  const defaultCarousel = isRecord(defaults.carousel) ? defaults.carousel : {};
  return {
    ...defaults,
    ...source,
    grid: {
      ...defaultGrid,
      ...(isRecord(source.grid) ? source.grid : {}),
    },
    scroller: {
      ...defaultScroller,
      ...(isRecord(source.scroller) ? source.scroller : {}),
    },
    carousel: {
      ...defaultCarousel,
      ...(isRecord(source.carousel) ? source.carousel : {}),
    },
  };
}

function normalizePageData(value: unknown): LooseObject | null {
  if (value == null) return { cells: [] };
  if (Array.isArray(value)) return { cells: value };
  if (!isRecord(value)) return null;
  if (value.cells !== undefined && !Array.isArray(value.cells)) return null;
  return { ...value, cells: Array.isArray(value.cells) ? value.cells : [] };
}

function normalizePageOptions(
  raw: unknown,
  defaults: LooseObject,
  resolution: { width: number; height: number }
): LooseObject {
  const options = mergeOptions(raw, defaults);
  const scroller = options.scroller as LooseObject;
  const background = isRecord(scroller.background) ? scroller.background : {};
  scroller.background = {
    opacity: 1,
    ...background,
    size: { width: resolution.width, height: resolution.height },
  };
  return options;
}

/**
 * 把外部读入的工程对象整理成完整的 AppConfig：
 * - 缺失的 options / grid / scroller / carousel / resolution 使用默认值补齐；
 * - pageData 统一为 X6 的 `{ cells: [...] }` 结构；
 * - 页面缺少 options 时复制工程级 options；
 * - 带 runtime 的页面做一次归一化。
 */
export function normalizeProjectConfig(input: unknown): AppConfig | null {
  if (!isRecord(input)) return null;
  const defaults = defaultConfig();
  const rawResolution = isRecord(input.resolution) ? input.resolution : {};
  const resolution = {
    type:
      typeof rawResolution.type === "number"
        ? rawResolution.type
        : defaults.resolution.type,
    width: positiveNumber(rawResolution.width, defaults.resolution.width),
    height: positiveNumber(rawResolution.height, defaults.resolution.height),
  };
  const options = normalizePageOptions(
    input.options,
    defaults.options as LooseObject,
    resolution
  );

  if (!Array.isArray(input.pages) || input.pages.length === 0) {
    return null;
  }
  const pages: Page[] = [];
  for (let index = 0; index < input.pages.length; index += 1) {
    const rawPage = input.pages[index];
    if (!isRecord(rawPage)) return null;
    const pageData = normalizePageData(rawPage.pageData);
    if (!pageData) return null;
    const title =
      typeof rawPage.title === "string" && rawPage.title.trim()
        ? rawPage.title.trim()
        : `Page ${index + 1}`;
    const page: Page = {
      title,
      pageData,
      options: normalizePageOptions(rawPage.options, options, resolution),
    };
    if (typeof rawPage.scale === "boolean") page.scale = rawPage.scale;
    if (isRecord(rawPage.pageDailog)) {
      page.pageDailog = cloneDeep(rawPage.pageDailog);
    }
    if (isRecord(rawPage.runtime)) {
      page.runtime = normalizePageRuntime(rawPage.runtime);
    }
    pages.push(page);
  }

  return {
    uuid:
      typeof input.uuid === "string" && input.uuid
        ? input.uuid
        : defaults.uuid,
    title:
      typeof input.title === "string" && input.title.trim()
        ? input.title.trim()
        : defaults.title,
    version:
      typeof input.version === "string" ? input.version : defaults.version,
    mode: typeof input.mode === "number" ? input.mode : defaults.mode,
    ...(typeof input.icon === "string" ? { icon: input.icon } : {}),
    ...(typeof input.desc === "string" ? { desc: input.desc } : {}),
    resolution,
    options,
    pages,
  };
}

/** 构造带格式标识的导出对象 */
export function createProjectFile(
  appConfig: AppConfig,
  now: Date = new Date()
): ProjectFile {
  return {
    format: PROJECT_FILE_FORMAT,
    version: PROJECT_FILE_VERSION,
    exportedAt: now.toISOString(),
    appConfig: cloneDeep(appConfig),
  };
}

/** 序列化为格式化 JSON 文本 */
export function serializeProjectFile(
  appConfig: AppConfig,
  now: Date = new Date()
): string {
  return `${JSON.stringify(createProjectFile(appConfig, now), null, 2)}\n`;
}

/**
 * 解析工程文件文本。兼容带格式标识的导出文件与裸 AppConfig JSON。
 * 失败时返回可直接翻译的错误键。
 */
export function parseProjectFile(input: string): ParseProjectResult {
  const text =
    typeof input === "string" ? input.replace(/^\uFEFF/, "").trim() : "";
  if (!text) return { ok: false, error: "project.error.empty" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "project.error.json" };
  }
  if (!isRecord(parsed)) return { ok: false, error: "project.error.format" };

  let candidate: unknown = parsed;
  if ("appConfig" in parsed) {
    if (
      parsed.format !== undefined &&
      parsed.format !== PROJECT_FILE_FORMAT
    ) {
      return { ok: false, error: "project.error.format" };
    }
    candidate = parsed.appConfig;
  } else if ("format" in parsed) {
    return { ok: false, error: "project.error.format" };
  }
  if (!isRecord(candidate)) return { ok: false, error: "project.error.format" };
  if (!Array.isArray(candidate.pages) || candidate.pages.length === 0) {
    return { ok: false, error: "project.error.pages" };
  }
  const config = normalizeProjectConfig(candidate);
  if (!config) return { ok: false, error: "project.error.pages" };
  return { ok: true, config };
}

/** 根据工程标题生成安全的文件名主体 */
function projectBaseName(title: string): string {
  const base = (title || "lwdesgin")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .slice(0, 60)
    .trim();
  return base || "lwdesgin";
}

/** 根据工程标题生成安全的导出文件名 */
export function projectFileName(title: string): string {
  return `${projectBaseName(title)}.json`;
}

/** 根据工程标题生成安全的导出图片文件名 */
export function projectImageFileName(title: string): string {
  return `${projectBaseName(title)}.png`;
}

/** 在浏览器中下载工程文件，返回实际文件名 */
export function downloadProjectFile(
  appConfig: AppConfig,
  now: Date = new Date()
): string {
  const fileName = projectFileName(appConfig.title);
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return fileName;
  }
  const blob = new Blob([serializeProjectFile(appConfig, now)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return fileName;
}
