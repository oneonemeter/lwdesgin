import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { defaultConfig, type AppConfig } from "/@/options/appOptions";
import {
  LWD_COMPRESSION_GZIP,
  LWD_CONTAINER_VERSION,
  LWD_FILE_EXTENSION,
  LWD_MAGIC,
  LWD_TEXT_PREFIX,
  PROJECT_FILE_FORMAT,
  PROJECT_FILE_VERSION,
  createProjectFile,
  isLwdBytes,
  normalizeProjectConfig,
  parseProjectFile,
  projectFileName,
  serializeProjectFile,
  serializeProjectLwd,
} from "/@/utils/projectFile";
import { gzipBytes } from "/@/utils/compress";
import { validateExpression } from "/@/runtime/expression";
import { normalizePageRuntime } from "/@/runtime/normalize";
import { RuntimeStore } from "/@/runtime/store";

const DEMO_PATH = resolve(import.meta.dirname, "../examples/heating-station-demo.lwd");

function buildSampleConfig(): AppConfig {
  const config = defaultConfig();
  config.title = "测试工程";
  config.resolution = { type: 0, width: 1920, height: 1080 };
  config.pages[0].title = "首页";
  config.pages[0].pageData = {
    cells: [
      {
        id: "node-1",
        shape: "shape-rect",
        x: 10,
        y: 20,
        width: 100,
        height: 40,
        data: { values: { text: "hello" } },
      },
    ],
  };
  config.pages[0].runtime = {
    variables: [{ key: "temp", type: "number", initial: 20 }],
    events: [],
    watchers: [],
    sources: [],
    theme: "dark",
    fit: "contain",
  };
  return config;
}

/** 手工构造带有效 LWDESIGN 头部的 .lwd 容器，用于验证载荷内部校验 */
async function craftLwd(payload: string): Promise<Uint8Array> {
  const raw = new TextEncoder().encode(payload);
  const compressed = await gzipBytes(raw);
  const out = new Uint8Array(16 + compressed.length);
  out.set(new TextEncoder().encode(LWD_MAGIC), 0);
  out[8] = LWD_CONTAINER_VERSION;
  out[9] = LWD_COMPRESSION_GZIP;
  new DataView(out.buffer).setUint32(12, raw.length, true);
  out.set(compressed, 16);
  return out;
}

describe("工程文件导入导出", () => {
  it("工程载荷带格式标识，经 .lwd 容器导出后可原样解析回来", async () => {
    const config = buildSampleConfig();
    const now = new Date("2026-01-02T03:04:05.000Z");
    const text = serializeProjectFile(config, now);
    const raw = JSON.parse(text);
    expect(raw.format).toBe(PROJECT_FILE_FORMAT);
    expect(raw.version).toBe(PROJECT_FILE_VERSION);
    expect(raw.exportedAt).toBe("2026-01-02T03:04:05.000Z");

    const result = await parseProjectFile(await serializeProjectLwd(config, now));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.title).toBe("测试工程");
    expect(result.config.resolution).toEqual({ type: 0, width: 1920, height: 1080 });
    expect(result.config.pages[0].title).toBe("首页");
    expect(result.config.pages[0].pageData.cells).toHaveLength(1);
    expect(result.config.pages[0].runtime?.theme).toBe("dark");
    expect(result.config.pages[0].runtime?.variables?.[0]).toMatchObject({
      key: "temp",
      type: "number",
      initial: 20,
    });
  });

  it("createProjectFile 会深拷贝工程，后续修改不影响快照", () => {
    const config = buildSampleConfig();
    const file = createProjectFile(config, new Date("2026-01-02T03:04:05.000Z"));
    config.title = "改过了";
    expect(file.appConfig.title).toBe("测试工程");
  });

  it("导出 .lwd：带 LWDESIGN 标识与 gzip 压缩，体积小于 JSON 且可还原", async () => {
    const config = buildSampleConfig();
    const now = new Date("2026-01-02T03:04:05.000Z");
    const json = serializeProjectFile(config, now);
    const bytes = await serializeProjectLwd(config, now);
    expect(new TextDecoder("ascii").decode(bytes.subarray(0, 8))).toBe(LWD_MAGIC);
    expect(bytes[8]).toBe(LWD_CONTAINER_VERSION);
    expect(bytes[9]).toBe(LWD_COMPRESSION_GZIP);
    expect(bytes[16]).toBe(0x1f);
    expect(bytes[17]).toBe(0x8b);
    expect(isLwdBytes(bytes)).toBe(true);
    expect(bytes.length).toBeLessThan(new TextEncoder().encode(json).length);
    // 载荷已压缩，不应出现明文工程标题
    const encoded = new TextDecoder("latin1").decode(bytes.subarray(16));
    expect(encoded.includes("测试工程")).toBe(false);

    const result = await parseProjectFile(bytes);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.title).toBe("测试工程");
    expect(result.config.pages[0].title).toBe("首页");
    expect(result.config.pages[0].runtime?.theme).toBe("dark");
  });

  it("仅接受 .lwd 容器与 LWD: 内嵌文本，旧版 JSON 不再兼容", async () => {
    const config = buildSampleConfig();
    const json = serializeProjectFile(config, new Date("2026-01-02T03:04:05.000Z"));
    // 旧版带 format 标识的 JSON 文本（字符串或字节）都不再接受
    expect(await parseProjectFile(json)).toEqual({
      ok: false,
      error: "project.error.format",
    });
    expect(await parseProjectFile(new TextEncoder().encode(json))).toEqual({
      ok: false,
      error: "project.error.format",
    });

    const bytes = await serializeProjectLwd(config);
    const base64 = Buffer.from(bytes).toString("base64");
    const fromEmbedded = await parseProjectFile(`${LWD_TEXT_PREFIX}${base64}`);
    expect(fromEmbedded.ok).toBe(true);
    if (fromEmbedded.ok) expect(fromEmbedded.config.title).toBe("测试工程");

    const fromBuffer = await parseProjectFile(bytes.buffer as ArrayBuffer);
    expect(fromBuffer.ok).toBe(true);
  });

  it("拒绝旧版 JSON 工程文件（无论是否带 format 标识）", async () => {
    const minimal = {
      title: "裸配置",
      pages: [
        {
          title: "页一",
          pageData: [{ id: "a", shape: "shape-rect" }],
        },
      ],
    };
    expect(await parseProjectFile(JSON.stringify(minimal))).toEqual({
      ok: false,
      error: "project.error.format",
    });
    expect(await parseProjectFile(JSON.stringify({ ...minimal, format: "other" }))).toEqual({
      ok: false,
      error: "project.error.format",
    });
    // 旧版带 format 标识与完整 appConfig 的 JSON 同样拒绝
    expect(
      await parseProjectFile(
        JSON.stringify({ format: PROJECT_FILE_FORMAT, version: 1, appConfig: minimal })
      )
    ).toEqual({ ok: false, error: "project.error.format" });
  });

  it("缺少页面数据时也可导入为空画布并归一化运行时", () => {
    const config = normalizeProjectConfig({
      pages: [{ title: "空页", pageData: null, runtime: { variables: [] } }],
    });
    expect(config).not.toBeNull();
    expect(config?.pages[0].pageData).toEqual({ cells: [] });
    expect(config?.pages[0].runtime?.theme).toBe("light");
  });

  it("无效内容返回可翻译的错误键", async () => {
    expect(await parseProjectFile("   ")).toEqual({ ok: false, error: "project.error.empty" });
    expect(await parseProjectFile("")).toEqual({ ok: false, error: "project.error.empty" });
    expect(await parseProjectFile(new Uint8Array())).toEqual({
      ok: false,
      error: "project.error.empty",
    });
    expect(await parseProjectFile("{bad")).toEqual({ ok: false, error: "project.error.format" });
    expect(await parseProjectFile("[]")).toEqual({ ok: false, error: "project.error.format" });
    expect(
      await parseProjectFile(JSON.stringify({ format: "other-tool", appConfig: {} }))
    ).toEqual({ ok: false, error: "project.error.format" });
    expect(
      await parseProjectFile(JSON.stringify({ pages: [{ pageData: null }] }))
    ).toEqual({ ok: false, error: "project.error.format" });
  });

  it("校验 .lwd 载荷内部结构与版本", async () => {
    const withMarker = (appConfig: unknown, version = PROJECT_FILE_VERSION) =>
      JSON.stringify({ format: PROJECT_FILE_FORMAT, version, appConfig });
    expect(await parseProjectFile(await craftLwd("not json"))).toEqual({
      ok: false,
      error: "project.error.corrupt",
    });
    expect(
      await parseProjectFile(await craftLwd(JSON.stringify({ pages: [{ pageData: null }] })))
    ).toEqual({ ok: false, error: "project.error.format" });
    expect(await parseProjectFile(await craftLwd(withMarker({ title: "无页面" })))).toEqual({
      ok: false,
      error: "project.error.pages",
    });
    expect(
      await parseProjectFile(
        await craftLwd(withMarker({ pages: [{ pageData: { cells: "bad" } }] }))
      )
    ).toEqual({ ok: false, error: "project.error.pages" });
    expect(
      await parseProjectFile(
        await craftLwd(withMarker({ pages: [{ pageData: { cells: [] } }] }, 999))
      )
    ).toEqual({ ok: false, error: "project.error.version" });
  });

  it("损坏或非 LWD 的字节数据返回对应错误", async () => {
    const bytes = await serializeProjectLwd(buildSampleConfig());
    // 非 UTF-8 二进制不是有效工程
    expect(await parseProjectFile(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toEqual({
      ok: false,
      error: "project.error.format",
    });
    // 没有 LWDESIGN 标识的字节数据（包括 UTF-8 JSON 字节）都被拒绝
    expect(await parseProjectFile(new Uint8Array([1, 2, 3, 4, 5]))).toEqual({
      ok: false,
      error: "project.error.format",
    });
    expect(await parseProjectFile(bytes.subarray(0, bytes.length - 12))).toEqual({
      ok: false,
      error: "project.error.corrupt",
    });
    const badVersion = bytes.slice();
    badVersion[8] = 99;
    expect(await parseProjectFile(badVersion)).toEqual({
      ok: false,
      error: "project.error.version",
    });
    const badMethod = bytes.slice();
    badMethod[9] = 7;
    expect(await parseProjectFile(badMethod)).toEqual({
      ok: false,
      error: "project.error.format",
    });
    expect(await parseProjectFile(`${LWD_TEXT_PREFIX}@@@`)).toEqual({
      ok: false,
      error: "project.error.corrupt",
    });
  });

  it("导出文件名按标题生成 .lwd 后缀并清理非法字符", () => {
    expect(LWD_FILE_EXTENSION).toBe(".lwd");
    expect(projectFileName("智慧供热监控大屏")).toBe("智慧供热监控大屏.lwd");
    expect(projectFileName('a/b:c*?"<>|d')).toBe("a-b-c-d.lwd");
    expect(projectFileName("   ")).toBe("lwdesgin.lwd");
  });
});

describe("随仓库提供的示例工程文件", () => {
  let result: Awaited<ReturnType<typeof parseProjectFile>>;

  beforeAll(async () => {
    result = await parseProjectFile(new Uint8Array(readFileSync(DEMO_PATH)));
  });

  it("是合法 .lwd 工程文件，包含 1920×1080 深色大屏与全部示例组件", () => {
    expect(isLwdBytes(new Uint8Array(readFileSync(DEMO_PATH)))).toBe(true);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { config } = result;
    expect(config.resolution).toEqual({ type: 0, width: 1920, height: 1080 });
    expect(config.options.scroller.background.color).toBe("#0b1220");
    expect(config.pages).toHaveLength(1);
    expect(config.pages[0].runtime?.theme).toBe("dark");
    expect(config.pages[0].runtime?.fit).toBe("contain");

    const cells = (config.pages[0].pageData.cells ?? []) as LooseObject[];
    const ids = cells.map((cell) => cell.id);
    expect(new Set(ids).size).toBe(ids.length);
    const shapes = new Set(cells.map((cell) => cell.shape));
    [
      "shape-screen-title-bar",
      "shape-screen-clock",
      "shape-screen-kpi",
      "shape-screen-panel-card",
      "shape-line",
      "shape-bar",
      "shape-pie",
      "shape-screen-progress",
      "shape-screen-status-tag",
      "shape-screen-rich-text",
      "shape-screen-data-table",
      "shape-screen-marquee",
    ].forEach((shape) => expect(shapes.has(shape)).toBe(true));
    expect(cells.filter((cell) => cell.shape === "shape-screen-kpi")).toHaveLength(4);
    expect(cells.filter((cell) => cell.shape === "shape-screen-progress")).toHaveLength(5);
    expect(
      cells.filter((cell) => cell.shape === "shape-screen-status-tag")
    ).toHaveLength(6);
    cells.forEach((cell) => {
      expect(cell.width).toBeGreaterThan(0);
      expect(cell.height).toBeGreaterThan(0);
      expect(cell.data?.values).toBeTruthy();
    });
  });

  it("绑定表达式、模拟数据源与 watcher 引用均合法", () => {
    if (!result.ok) return;
    const runtime = normalizePageRuntime(result.config.pages[0].runtime);
    const variableKeys = new Set(
      (runtime.variables ?? []).map((variable) => variable.key)
    );
    ["supplyTemp", "load", "flow", "pumpA", "pumpB", "pressure", "pumpOn", "loadState"].forEach(
      (key) => expect(variableKeys.has(key)).toBe(true)
    );
    expect(runtime.sources?.map((source) => source.id)).toContain("sim-load");
    expect(runtime.watchers?.length).toBeGreaterThanOrEqual(2);

    const cells = (result.config.pages[0].pageData.cells ?? []) as LooseObject[];
    let bindingCount = 0;
    cells.forEach((cell) => {
      const bindings = cell.data?.runtime?.bindings ?? [];
      bindings.forEach((binding: LooseObject) => {
        bindingCount += 1;
        expect(binding.target).toBe("value");
        expect(validateExpression(binding.expression).ok).toBe(true);
      });
    });
    expect(bindingCount).toBe(11);

    (runtime.sources ?? []).forEach((source) => {
      (source.mappings ?? []).forEach((mapping) => {
        expect(variableKeys.has(mapping.variable)).toBe(true);
        if (mapping.transform) {
          expect(validateExpression(mapping.transform).ok).toBe(true);
        }
      });
    });
    (runtime.watchers ?? []).forEach((watcher) => {
      expect(variableKeys.has(watcher.variable)).toBe(true);
      if (watcher.condition) {
        expect(validateExpression(watcher.condition).ok).toBe(true);
      }
      watcher.actions.forEach((action) => {
        if (action.type === "setVar") {
          expect(variableKeys.has(action.target ?? "")).toBe(true);
          if (action.value) expect(validateExpression(action.value).ok).toBe(true);
        }
      });
    });
  });

  it("运行时 watcher 根据负荷阈值联动状态变量", () => {
    if (!result.ok) return;
    const store = new RuntimeStore({
      pageRuntime: result.config.pages[0].runtime,
    });
    expect(store.getVariable("loadState")).toBe("normal");
    store.setVariable("load", 500);
    expect(store.getVariable("loadState")).toBe("warning");
    store.setVariable("load", 400);
    expect(store.getVariable("loadState")).toBe("normal");
    store.stop();
  });
});
