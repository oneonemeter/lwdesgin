import { cloneDeep } from "lodash";
import { defaultConfig, type AppConfig, type Page } from "/@/options/appOptions";
import { normalizePageRuntime } from "/@/runtime/normalize";
import {
  base64ToBytes,
  bytesToBase64,
  gunzipBytes,
  gzipBytes,
} from "./compress";

/** 工程数据的格式标识与版本，导入时用于识别 */
export const PROJECT_FILE_FORMAT = "lwdesgin-project";
export const PROJECT_FILE_VERSION = 1;

/** .lwd 工程文件容器标识（8 字节 ASCII） */
export const LWD_MAGIC = "LWDESIGN";
/** .lwd 容器格式版本 */
export const LWD_CONTAINER_VERSION = 1;
/** .lwd 容器压缩方式：gzip */
export const LWD_COMPRESSION_GZIP = 1;
/** .lwd 文件扩展名 */
export const LWD_FILE_EXTENSION = ".lwd";
/** 内嵌在 PNG 文本块里的 .lwd 数据使用的前缀（其后为 Base64 文本） */
export const LWD_TEXT_PREFIX = "LWD:";
/**
 * .lwd 固定头部（16 字节）：
 * 0-7 标识 "LWDESIGN"；8 容器版本；9 压缩方式；10-11 保留；
 * 12-15 未压缩 JSON 字节长度（uint32 小端）。
 */
const LWD_HEADER_SIZE = 16;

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

/**
 * 序列化为带格式标识的 JSON 文本（.lwd 容器内的载荷，也用于兼容旧版文本导入）。
 */
export function serializeProjectFile(
  appConfig: AppConfig,
  now: Date = new Date()
): string {
  return `${JSON.stringify(createProjectFile(appConfig, now), null, 2)}\n`;
}

/** 是否为带 .lwd 容器标识的字节数据 */
export function isLwdBytes(input: Uint8Array): boolean {
  if (input.length < LWD_HEADER_SIZE) return false;
  for (let i = 0; i < LWD_MAGIC.length; i += 1) {
    if (input[i] !== LWD_MAGIC.charCodeAt(i)) return false;
  }
  return true;
}

function buildLwdHeader(originalLength: number): Uint8Array {
  const header = new Uint8Array(LWD_HEADER_SIZE);
  for (let i = 0; i < LWD_MAGIC.length; i += 1) {
    header[i] = LWD_MAGIC.charCodeAt(i);
  }
  header[8] = LWD_CONTAINER_VERSION;
  header[9] = LWD_COMPRESSION_GZIP;
  new DataView(header.buffer).setUint32(12, originalLength >>> 0, true);
  return header;
}

/**
 * 生成 .lwd 工程文件字节：标识头 + gzip 压缩的工程 JSON（内含 format 标识）。
 */
export async function serializeProjectLwd(
  appConfig: AppConfig,
  now: Date = new Date()
): Promise<Uint8Array> {
  const raw = new TextEncoder().encode(serializeProjectFile(appConfig, now));
  const compressed = await gzipBytes(raw);
  const result = new Uint8Array(LWD_HEADER_SIZE + compressed.length);
  result.set(buildLwdHeader(raw.length), 0);
  result.set(compressed, LWD_HEADER_SIZE);
  return result;
}

type DecodedProjectText =
  | { ok: true; text: string }
  | { ok: false; error: string };

function readLwdUint32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(
    offset,
    true
  );
}

async function decodeLwdBytes(bytes: Uint8Array): Promise<DecodedProjectText> {
  if (!isLwdBytes(bytes)) return { ok: false, error: "project.error.format" };
  const containerVersion = bytes[8];
  if (containerVersion !== LWD_CONTAINER_VERSION) {
    return {
      ok: false,
      error:
        containerVersion > LWD_CONTAINER_VERSION
          ? "project.error.version"
          : "project.error.format",
    };
  }
  if (bytes[9] !== LWD_COMPRESSION_GZIP) {
    return { ok: false, error: "project.error.format" };
  }
  const originalLength = readLwdUint32(bytes, 12);
  let raw: Uint8Array;
  try {
    raw = await gunzipBytes(bytes.subarray(LWD_HEADER_SIZE));
  } catch {
    return { ok: false, error: "project.error.corrupt" };
  }
  if (raw.length !== originalLength) {
    return { ok: false, error: "project.error.corrupt" };
  }
  return { ok: true, text: new TextDecoder("utf-8").decode(raw) };
}

async function decodeLwdPayload(
  bytes: Uint8Array
): Promise<ParseProjectResult> {
  const decoded = await decodeLwdBytes(bytes);
  if ("error" in decoded) return { ok: false, error: decoded.error };
  return parseProjectJsonText(decoded.text);
}

/** 校验带标识的工程对象，缺少或不符合 format 标识一律拒绝 */
function validateProjectFileObject(parsed: unknown): ParseProjectResult {
  if (!isRecord(parsed)) return { ok: false, error: "project.error.format" };
  if (parsed.format !== PROJECT_FILE_FORMAT) {
    return { ok: false, error: "project.error.format" };
  }
  if (parsed.version !== undefined) {
    if (typeof parsed.version !== "number" || !Number.isFinite(parsed.version)) {
      return { ok: false, error: "project.error.format" };
    }
    if (parsed.version > PROJECT_FILE_VERSION) {
      return { ok: false, error: "project.error.version" };
    }
  }
  const candidate = parsed.appConfig;
  if (!isRecord(candidate)) return { ok: false, error: "project.error.format" };
  if (!Array.isArray(candidate.pages) || candidate.pages.length === 0) {
    return { ok: false, error: "project.error.pages" };
  }
  const config = normalizeProjectConfig(candidate);
  if (!config) return { ok: false, error: "project.error.pages" };
  return { ok: true, config };
}

function parseProjectJsonText(input: string): ParseProjectResult {
  const text = input.replace(/^\uFEFF/, "").trim();
  if (!text) return { ok: false, error: "project.error.empty" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "project.error.json" };
  }
  return validateProjectFileObject(parsed);
}

export type ProjectFileInput = string | Uint8Array | ArrayBuffer;

/**
 * 解析工程数据，仅接受带标识的内容：
 * - .lwd 容器字节（标识头 + gzip 压缩载荷）；
 * - 以 "LWD:" 开头的 Base64 文本（PNG 内嵌）；
 * - 带 format 标识的旧版 JSON 文本（裸 JSON / 任意 JSON 不再接受）。
 * 失败时返回可直接翻译的错误键。
 */
export async function parseProjectFile(
  input: ProjectFileInput
): Promise<ParseProjectResult> {
  if (typeof input === "string") {
    const text = input.replace(/^\uFEFF/, "").trim();
    if (!text) return { ok: false, error: "project.error.empty" };
    if (text.startsWith(LWD_TEXT_PREFIX)) {
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(text.slice(LWD_TEXT_PREFIX.length).trim());
      } catch {
        return { ok: false, error: "project.error.corrupt" };
      }
      return decodeLwdPayload(bytes);
    }
    return parseProjectJsonText(text);
  }
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length === 0) return { ok: false, error: "project.error.empty" };
  if (isLwdBytes(bytes)) return decodeLwdPayload(bytes);
  // 兼容旧版导出的带标识 JSON 文本；二进制或普通 JSON 在这里会被拒绝
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim();
  } catch {
    return { ok: false, error: "project.error.format" };
  }
  return parseProjectJsonText(text);
}

/** 生成可写入 PNG 文本块的工程数据文本（LWD 前缀 + Base64） */
export async function serializeProjectForImage(
  appConfig: AppConfig,
  now: Date = new Date()
): Promise<string> {
  const lwd = await serializeProjectLwd(appConfig, now);
  return `${LWD_TEXT_PREFIX}${bytesToBase64(lwd)}`;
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
  return `${projectBaseName(title)}${LWD_FILE_EXTENSION}`;
}

/** 根据工程标题生成安全的导出图片文件名（已带 .png 后缀时不重复追加） */
export function projectImageFileName(title: string): string {
  const base = projectBaseName(title).replace(/\.png$/i, "").trim();
  return `${base || "lwdesgin"}.png`;
}

/** 在浏览器中下载 .lwd 工程文件，返回实际文件名 */
export async function downloadProjectFile(
  appConfig: AppConfig,
  now: Date = new Date()
): Promise<string> {
  const fileName = projectFileName(appConfig.title);
  const data = await serializeProjectLwd(appConfig, now);
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return fileName;
  }
  const blob = new Blob([data.buffer as ArrayBuffer], {
    type: "application/octet-stream",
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
