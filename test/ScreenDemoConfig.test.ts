import { describe, expect, it, vi } from "vitest";

vi.mock("@antv/x6", () => ({ Graph: class {} }));
vi.mock("@antv/x6-react-shape", () => ({ register: vi.fn() }));

import { buildScreenDemoConfig } from "../playground/src/screen-demo/config";
import { validateExpression } from "/@/runtime/expression";
import { normalizePageRuntime } from "/@/runtime/normalize";
import { RuntimeStore } from "/@/runtime/store";

function collectStrings(input: unknown, out: string[] = []): string[] {
  if (typeof input === "string") out.push(input);
  else if (Array.isArray(input)) input.forEach((item) => collectStrings(item, out));
  else if (input && typeof input === "object") {
    Object.values(input as Record<string, unknown>).forEach((value) =>
      collectStrings(value, out)
    );
  }
  return out;
}

const EXPECTED_SHAPES = [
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
  "shape-screen-scroll-table",
  "shape-screen-marquee",
];

describe("示例大屏配置", () => {
  it("深色中文配置覆盖全部大屏组件与 1920×1080 分辨率", () => {
    const config = buildScreenDemoConfig("dark", "zh-CN");
    expect(config.resolution).toEqual({ type: 0, width: 1920, height: 1080 });
    expect(config.options.scroller.background.color).toBe("#0b1220");
    expect(config.pages).toHaveLength(1);

    const pageData = config.pages[0].pageData as LooseObject[];
    const shapes = new Set(pageData.map((node) => node.shape));
    EXPECTED_SHAPES.forEach((shape) => expect(shapes.has(shape)).toBe(true));
    // 4 个指标卡 / 3 个图表 / 2 个环形进度 + 3 个条形进度 / 6 个状态标签
    expect(pageData.filter((node) => node.shape === "shape-screen-kpi")).toHaveLength(4);
    expect(pageData.filter((node) => node.shape === "shape-screen-status-tag")).toHaveLength(6);
    expect(
      pageData.filter((node) => node.shape === "shape-screen-progress")
    ).toHaveLength(5);
    pageData.forEach((node) => {
      expect(node.width).toBeGreaterThan(0);
      expect(node.height).toBeGreaterThan(0);
      expect(node.data?.values).toBeTruthy();
    });

    const runtime = normalizePageRuntime(config.pages[0].runtime);
    expect(runtime.theme).toBe("dark");
    expect(runtime.fit).toBe("contain");
    expect(runtime.sources?.map((source) => source.id)).toContain("sim-load");
    expect(runtime.watchers?.length).toBeGreaterThanOrEqual(2);
  });

  it("亮色英文配置切换主题色与文案，且不含中文", () => {
    const config = buildScreenDemoConfig("light", "en");
    expect(config.options.scroller.background.color).toBe("#f0f0f0");
    expect(normalizePageRuntime(config.pages[0].runtime).theme).toBe("light");
    const strings = collectStrings(config.pages[0].pageData);
    expect(strings.some((text) => text.includes("Smart Heating Station"))).toBe(true);
    expect(strings.filter((text) => /[\u4e00-\u9fff]/.test(text))).toEqual([]);

    const darkConfig = buildScreenDemoConfig("dark", "zh-CN");
    const lightStrings = collectStrings(config.pages[0].pageData);
    const darkStrings = collectStrings(darkConfig.pages[0].pageData);
    expect(darkStrings).not.toEqual(lightStrings);
  });

  it("所有绑定、数据源转换与 watcher 动作表达式合法且引用已声明变量", () => {
    const config = buildScreenDemoConfig("dark", "zh-CN");
    const runtime = normalizePageRuntime(config.pages[0].runtime);
    const variableKeys = new Set(
      (runtime.variables ?? []).map((variable) => variable.key)
    );
    ["supplyTemp", "load", "flow", "pumpA", "pumpB", "pressure", "pumpOn", "loadState"].forEach(
      (key) => expect(variableKeys.has(key)).toBe(true)
    );

    const pageData = config.pages[0].pageData as LooseObject[];
    let bindingCount = 0;
    pageData.forEach((node) => {
      const bindings = node.data?.runtime?.bindings ?? [];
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

  it("watcher 根据负荷阈值联动状态变量", () => {
    const config = buildScreenDemoConfig("dark", "zh-CN");
    const store = new RuntimeStore({
      pageRuntime: config.pages[0].runtime,
    });
    expect(store.getVariable("loadState")).toBe("normal");
    store.setVariable("load", 500);
    expect(store.getVariable("loadState")).toBe("warning");
    store.setVariable("load", 400);
    expect(store.getVariable("loadState")).toBe("normal");
    store.stop();
  });
});
