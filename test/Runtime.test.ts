import { describe, expect, it, vi } from "vitest";
import {
  RuntimeSession,
  RuntimeStore,
  type RuntimeGraphLike,
  type RuntimeNodeLike,
} from "/@/runtime/store";
import {
  evaluateExpression,
  toBoolean,
  tryEvaluateExpression,
  validateExpression,
} from "/@/runtime/expression";
import {
  coerceVariableValue,
  isValidVariableKey,
  normalizePageRuntime,
  normalizeRuntimeCarousel,
} from "/@/runtime/normalize";
import {
  createDataSourceAdapter,
  getDataSourceAdapterTypes,
  registerDataSourceAdapter,
} from "/@/runtime/adapters";
import {
  getActiveRuntimeStore,
  setActiveRuntimeStore,
  subscribeActiveRuntimeStore,
} from "/@/runtime/activeStore";
import { runtimeThemeVars } from "/@/runtime/theme";
import type { NodeRuntime, PageRuntime } from "/@/runtime/types";
import {
  clampPercent,
  formatMetric,
  parseTableRows,
  resolveStatusTone,
  statusLabel,
} from "/@/plugins/screen/shared";
import { translate } from "/@/utils/translate";

interface MockNode extends RuntimeNodeLike {
  id: string;
  shape: string;
  data: LooseObject;
  getData: () => LooseObject;
  attr: ReturnType<typeof vi.fn>;
  isNode: () => boolean;
}

function createNode(
  id: string,
  shape: string,
  values: Record<string, unknown> = {},
  runtime?: NodeRuntime
): MockNode {
  const data: LooseObject = { values, ...(runtime ? { runtime } : {}) };
  return {
    id,
    shape,
    data,
    getData: () => data,
    attr: vi.fn(),
    isNode: () => true,
  };
}

function createGraph(nodes: MockNode[]): RuntimeGraphLike {
  return {
    getCells: () => nodes,
    getCellById: (id: string) => nodes.find((node) => node.id === id),
  };
}

describe("runtime expression", () => {
  it("支持算术、字符串拼接、三元、逻辑与成员访问", () => {
    expect(evaluateExpression("1 + 2 * 3")).toBe(7);
    expect(evaluateExpression("'a' + 1")).toBe("a1");
    expect(evaluateExpression("(1 + 2) * 3")).toBe(9);
    expect(evaluateExpression("10 % 3")).toBe(1);

    const scope = { count: 5, name: "pump", items: [10, 20, 30], info: { a: 2 } };
    expect(evaluateExpression("count > 2 ? 'high' : 'low'", scope)).toBe("high");
    expect(evaluateExpression("items[1] + info.a", scope)).toBe(22);
    expect(evaluateExpression("items.length", scope)).toBe(3);
    expect(evaluateExpression("count >= 5 && !false", scope)).toBe(true);
    expect(evaluateExpression("name.toUpperCase()", scope)).toBe("PUMP");
    expect(evaluateExpression("unknownVar", scope)).toBeUndefined();
    expect(Number.isNaN(evaluateExpression("1 / 0"))).toBe(true);
    expect(evaluateExpression("count === 5", scope)).toBe(true);
    expect(evaluateExpression("count !== 5", scope)).toBe(false);
  });

  it("内置函数白名单可用，且不能访问危险属性", () => {
    expect(evaluateExpression("clamp(value, 0, 100)", { value: 150 })).toBe(100);
    expect(evaluateExpression("round(1.236, 2)")).toBeCloseTo(1.24);
    expect(evaluateExpression("formatNumber(1234.5, 1)")).toBe("1,234.5");
    expect(evaluateExpression("if(flag, 'on', 'off')", { flag: true })).toBe("on");
    expect(evaluateExpression("concat('a', 2, 'b')")).toBe("a2b");
    expect(evaluateExpression("len(items)", { items: [1, 2, 3] })).toBe(3);

    const blocked = tryEvaluateExpression(
      "constructor.constructor('return process')()"
    );
    expect(blocked.ok).toBe(false);
    const proto = tryEvaluateExpression("a.__proto__");
    expect(proto.ok).toBe(false);
    const prototype = tryEvaluateExpression("a.prototype");
    expect(prototype.ok).toBe(false);
    const badMethod = tryEvaluateExpression("name.charAt(0)", { name: "abc" });
    expect(badMethod.ok).toBe(false);
  });

  it("错误表达式返回失败对象，validateExpression 提取变量依赖", () => {
    const failed = tryEvaluateExpression("1 +");
    expect(failed.ok).toBe(false);
    expect(failed.error).toBeTruthy();

    const validation = validateExpression(
      "count > 10 && status === 'ok' ? total : 0"
    );
    expect(validation.ok).toBe(true);
    expect(validation.dependencies.sort()).toEqual([
      "count",
      "status",
      "total",
    ]);

    const invalid = validateExpression("count +");
    expect(invalid.ok).toBe(false);
    expect(invalid.dependencies).toEqual([]);
  });

  it("toBoolean 兼容常见真假值", () => {
    expect(toBoolean(true)).toBe(true);
    expect(toBoolean(0)).toBe(false);
    expect(toBoolean("false")).toBe(false);
    expect(toBoolean("0")).toBe(false);
    expect(toBoolean("")).toBe(false);
    expect(toBoolean("running")).toBe(true);
  });
});

describe("runtime normalize", () => {
  it("变量名校验与值类型转换", () => {
    expect(isValidVariableKey("running")).toBe(true);
    expect(isValidVariableKey("_value$1")).toBe(true);
    expect(isValidVariableKey("1abc")).toBe(false);
    expect(isValidVariableKey("a-b")).toBe(false);

    expect(coerceVariableValue("12.5", "number")).toBe(12.5);
    expect(coerceVariableValue("abc", "number")).toBe(0);
    expect(coerceVariableValue(true, "number")).toBe(1);
    expect(coerceVariableValue("true", "boolean")).toBe(true);
    expect(coerceVariableValue("0", "boolean")).toBe(false);
    expect(coerceVariableValue(12, "string")).toBe("12");
    expect(coerceVariableValue(undefined, "any")).toBeUndefined();
  });

  it("页面配置归一化补齐默认值并去重变量", () => {
    const page = normalizePageRuntime({
      variables: [
        { key: "count", type: "number", initial: "3" },
        { key: "count", type: "string", initial: "dup" },
        { key: "bad key" },
        { key: "flag", type: "boolean", initial: 1, scope: "session" },
      ],
      theme: "unknown",
      fit: "stretch",
    });
    expect(page.theme).toBe("light");
    expect(page.fit).toBe("stretch");
    expect(page.variables).toHaveLength(2);
    expect(page.variables?.[0]).toMatchObject({
      key: "count",
      type: "number",
      initial: 3,
      scope: "page",
    });
    expect(page.variables?.[1]).toMatchObject({
      key: "flag",
      type: "boolean",
      initial: true,
      scope: "session",
    });

    expect(normalizePageRuntime(null)).toMatchObject({
      variables: [],
      events: [],
      watchers: [],
      sources: [],
      theme: "light",
      fit: "contain",
    });
  });

  it("轮播配置限制在合理区间", () => {
    expect(normalizeRuntimeCarousel(undefined)).toEqual({
      enabled: false,
      intervalMs: 5000,
    });
    expect(normalizeRuntimeCarousel({ enabled: true, intervalMs: 10 })).toEqual({
      enabled: true,
      intervalMs: 1000,
    });
    expect(
      normalizeRuntimeCarousel({ enabled: true, intervalMs: 9999999 }).intervalMs
    ).toBe(600000);
  });
});

describe("RuntimeStore 变量与绑定", () => {
  it("声明变量按类型初始化并按变更通知订阅者", () => {
    const store = new RuntimeStore({
      pageRuntime: {
        variables: [
          { key: "count", type: "number", initial: 1 },
          { key: "flag", type: "boolean", initial: false },
        ],
      },
    });
    expect(store.getVariable("count")).toBe(1);
    expect(store.getVariable("flag")).toBe(false);

    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.setVariable("count", 2);
    expect(store.getVariable("count")).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getVersion()).toBe(1);

    // 同值写入不重复通知
    store.setVariable("count", 2);
    expect(listener).toHaveBeenCalledTimes(1);

    store.toggleVariable("flag");
    expect(store.getVariable("flag")).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.toggleVariable("flag");
    expect(store.getVariable("flag")).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    store.stop();
  });

  it("resolveNodeState 应用值、显隐、禁用、填充与文字颜色绑定", () => {
    const pageRuntime: PageRuntime = {
      variables: [{ key: "count", type: "number", initial: 1 }],
    };
    const node = createNode(
      "kpi-1",
      "shape-screen-kpi",
      { value: 0 },
      {
        bindings: [
          { id: "b1", target: "value", expression: "count", mode: "twoWay" },
          { id: "b2", target: "visible", expression: "count > 0" },
          { id: "b3", target: "disabled", expression: "count > 100" },
          {
            id: "b4",
            target: "fill",
            expression: "count > 5 ? '#ff0000' : '#00ff00'",
          },
          { id: "b5", target: "color", expression: "'#123456'" },
        ],
      }
    );
    const store = new RuntimeStore({
      graph: createGraph([node]),
      pageRuntime,
      resolveSpec: () => ({ valuePath: ["value"], valueType: "number" }),
    });
    const spec = { valuePath: ["value"], valueType: "number" as const };
    const base = { value: 0, baseFill: "transparent" };

    let state = store.resolveNodeState(node, base, spec);
    expect(state.values).toEqual({ value: 1, baseFill: "transparent" });
    expect(state.visible).toBe(true);
    expect(state.disabled).toBe(false);
    expect(state.fill).toBe("#00ff00");
    expect(state.color).toBe("#123456");
    // 不修改原始基础值
    expect(base.value).toBe(0);

    store.setVariable("count", 6);
    state = store.resolveNodeState(node, base, spec);
    expect(state.values.value).toBe(6);
    expect(state.fill).toBe("#ff0000");

    store.setVariable("count", 200);
    state = store.resolveNodeState(node, base, spec);
    expect(state.disabled).toBe(true);

    store.setVariable("count", 0);
    state = store.resolveNodeState(node, base, spec);
    expect(state.visible).toBe(false);

    store.stop();
  });

  it("双向绑定：组件值变化写回变量并触发 change 事件", () => {
    const node = createNode(
      "switch-1",
      "shape-switch",
      { checked: false },
      {
        bindings: [
          { id: "b1", target: "value", expression: "pumpOn", mode: "twoWay" },
        ],
        events: [
          {
            id: "e1",
            type: "change",
            actions: [{ type: "setVar", target: "changed", value: "true" }],
          },
        ],
      }
    );
    const store = new RuntimeStore({
      graph: createGraph([node]),
      pageRuntime: {
        variables: [
          { key: "pumpOn", type: "boolean", initial: false },
          { key: "changed", type: "boolean", initial: false },
        ],
      },
      resolveSpec: (shape) =>
        shape === "shape-switch"
          ? { valuePath: ["checked"], valueType: "boolean" }
          : undefined,
    });

    node.data.values.checked = true;
    store.handleNodeDataChange(node);
    expect(store.getVariable("pumpOn")).toBe(true);
    expect(store.getVariable("changed")).toBe(true);

    // 非双向绑定不写回变量
    const node2 = createNode(
      "switch-2",
      "shape-switch",
      { checked: false },
      {
        bindings: [{ id: "b2", target: "value", expression: "other" }],
      }
    );
    const store2 = new RuntimeStore({
      graph: createGraph([node2]),
      pageRuntime: {
        variables: [{ key: "other", type: "boolean", initial: false }],
      },
      resolveSpec: () => ({ valuePath: ["checked"], valueType: "boolean" }),
    });
    node2.data.values.checked = true;
    store2.handleNodeDataChange(node2);
    expect(store2.getVariable("other")).toBe(false);

    store.stop();
    store2.stop();
  });

  it("声明不同作用域变量：session 跨 store 保留", () => {
    const session = new RuntimeSession();
    const pageRuntime: PageRuntime = {
      variables: [
        { key: "pageVar", type: "number", initial: 1, scope: "page" },
        { key: "sessionVar", type: "number", initial: 5, scope: "session" },
      ],
    };
    const first = new RuntimeStore({ session, pageRuntime });
    expect(first.getVariable("sessionVar")).toBe(5);
    first.setVariable("sessionVar", 9);
    first.setVariable("pageVar", 7);
    first.stop();

    const second = new RuntimeStore({ session, pageRuntime });
    expect(second.getVariable("sessionVar")).toBe(9);
    expect(second.getVariable("pageVar")).toBe(1);
    second.stop();
  });

  it("resetVariables 恢复初始值并支持指定变量", () => {
    const store = new RuntimeStore({
      pageRuntime: {
        variables: [
          { key: "count", type: "number", initial: 1 },
          { key: "name", type: "string", initial: "a" },
        ],
      },
    });
    store.setVariable("count", 5);
    store.setVariable("name", "b");
    store.resetVariables("count");
    expect(store.getVariable("count")).toBe(1);
    expect(store.getVariable("name")).toBe("b");

    store.setVariable("name", "c");
    store.resetVariables();
    expect(store.getVariable("name")).toBe("a");
    expect(store.getLogs().some((entry) => entry.text === translate("runtime.log.reset"))).toBe(
      true
    );
    store.stop();
  });
});

describe("RuntimeStore 事件、动作与监听", () => {
  it("节点点击事件执行设置变量、取反、提示与页面跳转动作", () => {
    const onMessage = vi.fn();
    const navigatePage = vi.fn();
    const button = createNode(
      "btn-1",
      "shape-button",
      {},
      {
        events: [
          {
            id: "e-click",
            type: "click",
            actions: [
              { type: "setVar", target: "count", value: "count + 1" },
              { type: "toggleVar", target: "flag" },
              { type: "message", text: "'hello ' + count" },
              { type: "navigatePage", page: "2" },
              {
                type: "setVar",
                target: "guarded",
                value: "'yes'",
                condition: "flag === true",
              },
              {
                type: "setVar",
                target: "skipped",
                value: "'no'",
                condition: "flag === false",
              },
            ],
          },
        ],
      }
    );
    const store = new RuntimeStore({
      graph: createGraph([button]),
      pageRuntime: {
        variables: [
          { key: "count", type: "number", initial: 1 },
          { key: "flag", type: "boolean", initial: false },
        ],
      },
      onMessage,
      navigatePage,
    });

    store.dispatchNodeEvent(button, "click");
    expect(store.getVariable("count")).toBe(2);
    expect(store.getVariable("flag")).toBe(true);
    expect(store.getVariable("guarded")).toBe("yes");
    expect(store.getVariable("skipped")).toBeUndefined();
    expect(onMessage).toHaveBeenCalledWith("hello 2", "info");
    expect(navigatePage).toHaveBeenCalledWith("2");
    expect(
      store.getLogs().some((entry) => entry.text.includes("node:btn-1:click"))
    ).toBe(true);

    // 节点事件条件不满足时不执行
    const guardedNode = createNode(
      "btn-2",
      "shape-button",
      {},
      {
        events: [
          {
            id: "e2",
            type: "click",
            condition: "count > 10",
            actions: [{ type: "setVar", target: "count", value: "0" }],
          },
        ],
      }
    );
    store.dispatchNodeEvent(guardedNode, "click");
    expect(store.getVariable("count")).toBe(2);
    store.stop();
  });

  it("页面加载事件与变量监听按条件执行动作", () => {
    const store = new RuntimeStore({
      pageRuntime: {
        variables: [
          { key: "count", type: "number", initial: 0 },
          { key: "alarm", type: "string", initial: "idle" },
          { key: "booted", type: "boolean", initial: false },
        ],
        events: [
          {
            id: "e-load",
            type: "load",
            actions: [{ type: "setVar", target: "booted", value: "true" }],
          },
          {
            id: "e-leave",
            type: "leave",
            actions: [{ type: "setVar", target: "left", value: "true" }],
          },
        ],
        watchers: [
          {
            id: "w1",
            variable: "count",
            condition: "count >= 10",
            actions: [{ type: "setVar", target: "alarm", value: "'high'" }],
          },
        ],
      },
    });

    store.start();
    expect(store.getVariable("booted")).toBe(true);
    expect(getActiveRuntimeStore()).toBe(store);

    store.setVariable("count", 10);
    expect(store.getVariable("alarm")).toBe("high");
    store.setVariable("count", 3);
    expect(store.getVariable("alarm")).toBe("high");

    store.stop();
    expect(store.getVariable("left")).toBe(true);
    expect(getActiveRuntimeStore()).toBeNull();
  });

  it("变量互相监听形成循环时触发保护并终止", () => {
    const store = new RuntimeStore({
      pageRuntime: {
        variables: [
          { key: "a", type: "boolean", initial: false },
          { key: "b", type: "boolean", initial: false },
        ],
        watchers: [
          {
            id: "wa",
            variable: "a",
            actions: [{ type: "setVar", target: "b", value: "!b" }],
          },
          {
            id: "wb",
            variable: "b",
            actions: [{ type: "setVar", target: "a", value: "!a" }],
          },
        ],
      },
    });

    store.setVariable("a", true);
    const warnings = store
      .getLogs()
      .filter((entry) => entry.tone === "warn")
      .map((entry) => entry.text);
    expect(warnings.length).toBeGreaterThan(0);
    expect(
      warnings.some(
        (text) =>
          text === translate("runtime.log.tooManyActions") ||
          text === translate("runtime.log.watchLoop")
      )
    ).toBe(true);
    store.stop();
  });

  it("openUrl 记录日志，resetVars 支持全部或指定变量", () => {
    const store = new RuntimeStore({
      pageRuntime: {
        variables: [{ key: "count", type: "number", initial: 1 }],
      },
    });
    store.setVariable("count", 8);
    store.runActions([{ type: "resetVars" }]);
    expect(store.getVariable("count")).toBe(1);

    store.setVariable("count", 3);
    store.runActions([{ type: "resetVars", target: "count" }]);
    expect(store.getVariable("count")).toBe(1);

    store.runActions([{ type: "openUrl", url: "https://example.com" }]);
    expect(
      store.getLogs().some((entry) => entry.text.includes("https://example.com"))
    ).toBe(true);
    store.stop();
  });
});

describe("RuntimeStore 数据源与原生图形同步", () => {
  it("内置 local / simulate 适配器写入变量并在停止时清理", () => {
    expect(getDataSourceAdapterTypes()).toEqual(
      expect.arrayContaining(["local", "simulate"])
    );
    expect(createDataSourceAdapter("unknown-type")).toBeNull();

    const store = new RuntimeStore({
      pageRuntime: {
        variables: [
          { key: "temp", type: "number", initial: 0 },
          { key: "written", type: "number", initial: 0 },
        ],
        sources: [
          {
            id: "sim-1",
            type: "simulate",
            enabled: true,
            config: {
              intervalMs: 60000,
              pattern: "constant",
              value: 42,
            },
            mappings: [{ sourceKey: "value", variable: "temp" }],
          },
          {
            id: "local-1",
            type: "local",
            config: {},
            mappings: [{ sourceKey: "value", variable: "written" }],
          },
        ],
        events: [
          {
            id: "e-load",
            type: "load",
            actions: [
              {
                type: "callSource",
                sourceId: "local-1",
                target: "value",
                value: "7",
              },
            ],
          },
        ],
      },
    });
    store.start();
    expect(store.getVariable("temp")).toBe(42);
    expect(store.getVariable("written")).toBe(7);
    expect(
      store.getLogs().some((entry) => entry.text === translate("runtime.log.started"))
    ).toBe(true);
    store.stop();

    // 未注册类型记录警告但不会抛错
    const missing = new RuntimeStore({
      pageRuntime: {
        sources: [
          { id: "mqtt-1", type: "mqtt", enabled: true, config: {} },
        ],
      },
    });
    missing.start();
    expect(missing.getLogs().some((entry) => entry.tone === "warn")).toBe(true);
    missing.stop();
  });

  it("扩展适配器可通过 registerDataSourceAdapter 注册，callSource 支持写入", () => {
    const write = vi.fn();
    const created = vi.fn();
    // 通过返回带 write 的适配器验证扩展接口
    registerDataSourceAdapter("test-http", () => {
      created();
      return {
        type: "test-http",
        connect: vi.fn(),
        disconnect: vi.fn(),
        write,
      };
    });

    const store = new RuntimeStore({
      pageRuntime: {
        sources: [{ id: "http-1", type: "test-http", enabled: true, config: {} }],
      },
    });
    store.start();
    expect(created).toHaveBeenCalledTimes(1);
    store.runActions([
      { type: "callSource", sourceId: "http-1", target: "value", value: "123" },
    ]);
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0]?.[0]).toBe(store);
    expect(write.mock.calls[0]?.[2]).toBe("value");
    expect(write.mock.calls[0]?.[3]).toBe(123);
    store.stop();
  });

  it("原生 X6 图形在变量变化时同步显示与颜色绑定", () => {
    const native = createNode(
      "rect-1",
      "rect",
      {},
      {
        bindings: [
          { id: "b1", target: "visible", expression: "show" },
          { id: "b2", target: "fill", expression: "paint" },
          { id: "b3", target: "color", expression: "paint" },
        ],
      }
    );
    const reactNode = createNode(
      "shape-1",
      "shape-screen-kpi",
      { value: 0 },
      {
        bindings: [
          { id: "r1", target: "value", expression: "paint" },
        ],
      }
    );
    const store = new RuntimeStore({
      graph: createGraph([native, reactNode]),
      pageRuntime: {
        variables: [
          { key: "show", type: "boolean", initial: true },
          { key: "paint", type: "string", initial: "#111111" },
        ],
      },
    });
    store.setVariable("show", false);
    expect(native.attr).toHaveBeenCalledWith("body/display", "none");
    expect(native.attr).toHaveBeenCalledWith("text/display", "none");

    store.setVariable("paint", "#ff0000");
    expect(native.attr).toHaveBeenCalledWith("body/fill", "#ff0000");
    expect(native.attr).toHaveBeenCalledWith("text/fill", "#ff0000");
    // React 组件不通过原生 attr 同步
    expect(reactNode.attr).not.toHaveBeenCalled();
    store.stop();
  });

  it("animation / sound 绑定：变量表达式驱动节点动效与音乐开关", () => {
    const node = createNode(
      "pump-1",
      "rect",
      {
        animation: { value: false, effect: "upDown" },
        soundData: { value: false, soundUrl: "alarm.mp3" },
      },
      {
        bindings: [
          { id: "m1", target: "animation", expression: "running" },
          { id: "m2", target: "sound", expression: "temp > 50" },
        ],
      }
    );
    const setData = vi.fn();
    (node as unknown as { setData: unknown }).setData = setData;
    const store = new RuntimeStore({
      graph: createGraph([node]),
      pageRuntime: {
        variables: [
          { key: "running", type: "boolean", initial: false },
          { key: "temp", type: "number", initial: 20 },
        ],
      },
    });
    store.setVariable("running", true);
    expect(setData).toHaveBeenCalledTimes(1);
    const first = setData.mock.calls[0][0] as {
      values: { animation: { value: unknown }; soundData: { value: unknown } };
    };
    expect(first.values.animation.value).toBe(true);
    // temp 未超阈值，音乐开关保持不变
    expect(first.values.soundData.value).toBe(false);

    store.setVariable("temp", 60);
    const last = setData.mock.calls.at(-1)![0] as typeof first;
    expect(last.values.soundData.value).toBe(true);

    // 值未变化时不重复写入
    const calls = setData.mock.calls.length;
    store.setVariable("running", true);
    expect(setData.mock.calls.length).toBe(calls);
    store.stop();
  });

  it("边连线支持动效/显隐/线条颜色点位绑定", () => {
    const edge = createNode(
      "edge-1",
      "edge",
      { animation: { value: false } },
      {
        bindings: [
          { id: "e1", target: "animation", expression: "running" },
          { id: "e2", target: "visible", expression: "show" },
          { id: "e3", target: "color", expression: "paint" },
        ],
      }
    );
    edge.isNode = () => false;
    (edge as unknown as { isEdge: () => boolean }).isEdge = () => true;
    const setData = vi.fn();
    const setVisible = vi.fn();
    (edge as unknown as { setData: unknown }).setData = (patch: LooseObject) => {
      Object.assign((edge as unknown as { data: LooseObject }).data, patch);
      setData(patch);
    };
    (edge as unknown as { setVisible: unknown }).setVisible = setVisible;
    const store = new RuntimeStore({
      graph: createGraph([edge]),
      pageRuntime: {
        variables: [
          { key: "running", type: "boolean", initial: false },
          { key: "show", type: "boolean", initial: true },
          { key: "paint", type: "string", initial: "#5a8ee0" },
        ],
      },
    });

    // 动效绑定：表达式结果写入连线 values.animation.value
    store.setVariable("running", true);
    expect(setData).toHaveBeenCalledTimes(1);
    const first = setData.mock.calls[0][0] as {
      values: { animation: { value: unknown } };
    };
    expect(first.values.animation.value).toBe(true);

    // 显隐绑定：走 setVisible
    store.setVariable("show", false);
    expect(setVisible).toHaveBeenCalledWith(false);
    store.setVariable("show", true);
    expect(setVisible).toHaveBeenLastCalledWith(true);

    // 颜色绑定：作用于线条描边
    store.setVariable("paint", "#00ff00");
    expect(edge.attr).toHaveBeenCalledWith("line/stroke", "#00ff00");
    store.stop();
  });

  it("无绑定数据的连线不触发同步", () => {
    const edge = createNode("edge-2", "edge", {});
    edge.isNode = () => false;
    const setData = vi.fn();
    const setVisible = vi.fn();
    (edge as unknown as { setData: unknown }).setData = setData;
    (edge as unknown as { setVisible: unknown }).setVisible = setVisible;
    const store = new RuntimeStore({
      graph: createGraph([edge]),
      pageRuntime: {
        variables: [{ key: "running", type: "boolean", initial: false }],
      },
    });
    store.setVariable("running", true);
    expect(setData).not.toHaveBeenCalled();
    expect(setVisible).not.toHaveBeenCalled();
    store.stop();
  });

  it("切换激活 store 时通知订阅者，重复设置同一 store 不重复通知", () => {
    const listener = vi.fn();
    const off = subscribeActiveRuntimeStore(listener);
    const store = new RuntimeStore();
    store.start();
    expect(getActiveRuntimeStore()).toBe(store);
    expect(listener).toHaveBeenCalledTimes(1);

    setActiveRuntimeStore(store);
    expect(listener).toHaveBeenCalledTimes(1);

    store.stop();
    expect(getActiveRuntimeStore()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
    off();
  });

  it("theme 变量按主题输出 CSS 变量，默认浅色且不使用蓝色", () => {
    const dark = runtimeThemeVars("dark");
    expect(dark["--lw-screen-accent"]).toBe("#e5e5e5");
    expect(dark["--lw-screen-fill"]).toBeTruthy();
    expect(runtimeThemeVars("light")["--lw-screen-accent"]).toBe("#333333");
    expect(runtimeThemeVars("industrial")["--lw-screen-accent"]).toBe("#00c8aa");
    expect(runtimeThemeVars("unknown")).toEqual(runtimeThemeVars("light"));
    expect(runtimeThemeVars()).toEqual(runtimeThemeVars("light"));
  });
});

describe("screen shared helpers", () => {
  it("parseTableRows 支持文本、JSON、数组与对象", () => {
    expect(parseTableRows("a|b\nc|d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
    expect(parseTableRows('[{"name":"pump","value":1}]')).toEqual([
      ["pump", "1"],
    ]);
    expect(parseTableRows([["x", 1], "y|2"])).toEqual([
      ["x", "1"],
      ["y", "2"],
    ]);
    expect(parseTableRows({ a: 1, b: 2 })).toEqual([
      ["a", "1"],
      ["b", "2"],
    ]);
    expect(parseTableRows("")).toEqual([]);
    expect(parseTableRows(undefined)).toEqual([]);
  });

  it("formatMetric 与 clampPercent 处理边界值", () => {
    expect(formatMetric(1234.5, 1, true)).toBe("1,234.5");
    expect(formatMetric(-1234567, 0, true)).toBe("-1,234,567");
    expect(formatMetric(1234.5, 2, false)).toBe("1234.50");
    expect(formatMetric("abc", 0, true)).toBe("abc");
    expect(formatMetric(null, 0, true)).toBe("-");
    expect(clampPercent(150, 100)).toBe(100);
    expect(clampPercent(50, 100)).toBe(50);
    expect(clampPercent(50, 0)).toBe(0);
    expect(clampPercent(-10, 100)).toBe(0);
  });

  it("状态词归一化与本地化标签", () => {
    expect(resolveStatusTone("normal")).toBe("ok");
    expect(resolveStatusTone(true)).toBe("ok");
    expect(resolveStatusTone("warning")).toBe("warn");
    expect(resolveStatusTone("alarm")).toBe("danger");
    expect(resolveStatusTone("stopped")).toBe("idle");
    expect(resolveStatusTone("custom")).toBe("info");
    expect(statusLabel("running")).toBe(translate("screen.status.running"));
    expect(statusLabel("自定义状态")).toBe("自定义状态");
  });
});
describe("RuntimeStore 节点归属", () => {
  it("节点 id 匹配当前画布时归属为真，其他画布节点为假", () => {
    const node = createNode("n1", "shape-screen-kpi", { value: 0 });
    const foreign = createNode("n2", "shape-screen-kpi", { value: 0 });
    const store = new RuntimeStore({ graph: createGraph([node]) });
    expect(store.ownsNode(node)).toBe(true);
    expect(store.ownsNode(foreign)).toBe(false);
    expect(store.ownsNode(null)).toBe(false);
  });

  it("X6 节点的 model 指向 Model 实例时仍可判定归属", () => {
    const graphModel = { name: "model" };
    const node = {
      id: "n1",
      getData: () => ({}),
      model: graphModel,
    };
    const foreign = {
      id: "n2",
      getData: () => ({}),
      model: { name: "other" },
    };
    const graph = {
      getCells: () => [node],
      model: graphModel,
    } as RuntimeGraphLike & { model: unknown };
    const store = new RuntimeStore({ graph });
    expect(store.ownsNode(node)).toBe(true);
    expect(store.ownsNode(foreign)).toBe(false);
  });
});
