import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { defaultConfig, type AppConfig } from "/@/options/appOptions";
import {
  PROJECT_FILE_FORMAT,
  PROJECT_FILE_VERSION,
  createProjectFile,
  normalizeProjectConfig,
  parseProjectFile,
  projectFileName,
  serializeProjectFile,
} from "/@/utils/projectFile";
import { validateExpression } from "/@/runtime/expression";
import { normalizePageRuntime } from "/@/runtime/normalize";
import { RuntimeStore } from "/@/runtime/store";

const DEMO_PATH = resolve(import.meta.dirname, "../examples/heating-station-demo.json");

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

describe("工程文件导入导出", () => {
  it("导出为带格式标识的 JSON，并可原样解析回来", () => {
    const config = buildSampleConfig();
    const text = serializeProjectFile(config, new Date("2026-01-02T03:04:05.000Z"));
    const raw = JSON.parse(text);
    expect(raw.format).toBe(PROJECT_FILE_FORMAT);
    expect(raw.version).toBe(PROJECT_FILE_VERSION);
    expect(raw.exportedAt).toBe("2026-01-02T03:04:05.000Z");

    const result = parseProjectFile(text);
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

  it("兼容裸 AppConfig JSON，并补齐缺失的选项与分辨率", () => {
    const minimal = {
      title: "裸配置",
      pages: [
        {
          title: "页一",
          pageData: [{ id: "a", shape: "shape-rect" }],
        },
      ],
    };
    const result = parseProjectFile(JSON.stringify(minimal));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { config } = result;
    expect(config.title).toBe("裸配置");
    expect(config.resolution.width).toBeGreaterThan(0);
    expect(config.options.grid).toBeTruthy();
    expect(config.options.scroller?.background).toBeTruthy();
    expect(config.pages[0].pageData).toEqual({
      cells: [{ id: "a", shape: "shape-rect" }],
    });
    expect(config.pages[0].options?.grid).toBeTruthy();
  });

  it("缺少页面数据时也可导入为空画布并归一化运行时", () => {
    const config = normalizeProjectConfig({
      pages: [{ title: "空页", pageData: null, runtime: { variables: [] } }],
    });
    expect(config).not.toBeNull();
    expect(config?.pages[0].pageData).toEqual({ cells: [] });
    expect(config?.pages[0].runtime?.theme).toBe("light");
  });

  it("无效文件返回可翻译的错误键", () => {
    expect(parseProjectFile("   ")).toEqual({ ok: false, error: "project.error.empty" });
    expect(parseProjectFile("{bad")).toEqual({ ok: false, error: "project.error.json" });
    expect(parseProjectFile("[]")).toEqual({ ok: false, error: "project.error.format" });
    expect(
      parseProjectFile(JSON.stringify({ format: "other-tool", appConfig: {} }))
    ).toEqual({ ok: false, error: "project.error.format" });
    expect(parseProjectFile(JSON.stringify({ title: "无页面" }))).toEqual({
      ok: false,
      error: "project.error.pages",
    });
    expect(
      parseProjectFile(JSON.stringify({ pages: [{ pageData: { cells: "bad" } }] }))
    ).toEqual({ ok: false, error: "project.error.pages" });
  });

  it("导出文件名按标题生成并清理非法字符", () => {
    expect(projectFileName("智慧供热监控大屏")).toBe("智慧供热监控大屏.json");
    expect(projectFileName('a/b:c*?"<>|d')).toBe("a-b-c-d.json");
    expect(projectFileName("   ")).toBe("lwdesgin.json");
  });
});

describe("随仓库提供的示例工程文件", () => {
  const result = parseProjectFile(readFileSync(DEMO_PATH, "utf8"));

  it("是合法工程文件，包含 1920×1080 深色大屏与全部示例组件", () => {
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
