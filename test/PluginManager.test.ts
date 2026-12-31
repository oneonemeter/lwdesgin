import { describe, expect, it, vi } from "vitest";
import { PluginManager } from "/@/plugin/manager";
import { definePlugin } from "/@/plugin/definePlugin";
import type { IPlugin, IPluginInfo } from "/@/plugin/types";
import { BUILTIN_GROUP_ORDER } from "/@/plugins/builtinGroups";
import { translate } from "/@/utils/translate";

vi.mock("@antv/x6", () => ({ Graph: class {} }));
vi.mock("@antv/x6-react-shape", () => ({ register: vi.fn() }));

function createPlugin(overrides: Partial<IPlugin> = {}): IPlugin {
  return {
    info: {
      id: "test-plugin",
      name: "测试组件",
      group: "测试分组",
    },
    realMetaData: { shape: "shape-test" },
    register: vi.fn(),
    ...overrides,
  };
}

function createInfoPlugin(
  id: string,
  group: string,
  info: Partial<IPluginInfo> = {},
  extra: Partial<IPlugin> = {}
): IPlugin {
  return {
    info: { id, name: id, group, ...info },
    realMetaData: { shape: "shape-test" },
    register: vi.fn(),
    ...extra,
  };
}

describe("PluginManager registration flags", () => {
  it("registered=false 时不注册 shape，也不进入注册表", () => {
    const manager = new PluginManager();
    const register = vi.fn();
    manager.register(createPlugin({ registered: false, register }));

    expect(manager.list()).toHaveLength(0);
    expect(manager.getGroups().size).toBe(0);
    expect(register).not.toHaveBeenCalled();
  });

  it("visible=false 时注册，但不进入组件库分组", () => {
    const manager = new PluginManager();
    const register = vi.fn();
    manager.register(createPlugin({ visible: false, register }));

    expect(manager.list()).toHaveLength(1);
    expect(manager.getGroups().size).toBe(0);
    expect(manager.get("test-plugin")?.visible).toBe(false);
    expect(register).toHaveBeenCalledTimes(1);
  });

  it("不填写时默认注册并显示", () => {
    const manager = new PluginManager();
    const register = vi.fn();
    manager.register(createPlugin({ register }));

    expect(manager.list()).toHaveLength(1);
    expect(manager.getGroups().get("测试分组")).toHaveLength(1);
    expect(register).toHaveBeenCalledTimes(1);
  });
});

describe("PluginManager 组件栏排序", () => {
  it("组内按 order 升序：0 就是 0 不做偏移，不做上限限制，负数按 0 处理", () => {
    const manager = new PluginManager();
    // 内置组件：默认 0、显式 10
    manager.register(createInfoPlugin("b-default", "分组A"), { builtin: true });
    manager.register(createInfoPlugin("b-10", "分组A", { order: 10 }), {
      builtin: true,
    });
    // 第三方组件：order 按字面值参与排序，0 即 0，负数按 0，可大于 99
    manager.register(createInfoPlugin("e-0", "分组A", { order: 0 }));
    manager.register(createInfoPlugin("e-5", "分组A", { order: 5 }));
    manager.register(createInfoPlugin("e-neg", "分组A", { order: -3 }));
    manager.register(createInfoPlugin("e-big", "分组A", { order: 1000 }));
    manager.register(createInfoPlugin("e-none", "分组A"));

    // order 相同的按名称（这里即 id）升序排列
    const expected = [
      "b-default",
      "e-0",
      "e-neg",
      "e-none",
      "e-5",
      "b-10",
      "e-big",
    ];
    expect(
      manager.getByGroup("分组A").map((plugin) => plugin.info.id)
    ).toEqual(expected);
    expect(
      Array.from(manager.getGroups().get("分组A") ?? []).map(
        (plugin) => plugin.info.id
      )
    ).toEqual(expected);
  });

  it("分组排序：defineGroup 优先，第三方 groupOrder=0 实际为 101，同组取最小值并警告", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const manager = new PluginManager();
    manager.defineGroup({ name: "基础", order: 10 });
    manager.defineGroup({ name: "图表", order: 20 });
    manager.defineGroup({ name: "表单", order: 30 });

    manager.register(createInfoPlugin("t-a", "第三方A"));
    manager.register(createInfoPlugin("t-b", "第三方B", { groupOrder: 0 }));
    manager.register(createInfoPlugin("t-c", "第三方C", { groupOrder: 5 }));
    manager.register(createInfoPlugin("t-d", "第三方D", { groupOrder: 2 }));
    manager.register(createInfoPlugin("t-e1", "第三方E", { groupOrder: 1 }));
    manager.register(createInfoPlugin("t-e2", "第三方E", { groupOrder: 3 }));
    manager.register(createInfoPlugin("b1", "基础"), { builtin: true });
    manager.register(createInfoPlugin("c1", "图表"), { builtin: true });
    manager.register(createInfoPlugin("f1", "表单"), { builtin: true });

    // 第三方A 未填写 → 101；第三方B groupOrder=0 → 101；C → 106；D → 103；E 冲突取最小 1 → 102
    expect(Array.from(manager.getGroups().keys())).toEqual([
      "基础",
      "图表",
      "表单",
      "第三方A",
      "第三方B",
      "第三方E",
      "第三方D",
      "第三方C",
    ]);
    expect(
      manager.getSortedGroups().map(({ name, order }) => [name, order])
    ).toEqual([
      ["基础", 10],
      ["图表", 20],
      ["表单", 30],
      ["第三方A", 101],
      ["第三方B", 101],
      ["第三方E", 102],
      ["第三方D", 103],
      ["第三方C", 106],
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();

    manager.defineGroup({ name: "第三方C", order: 15 });
    expect(Array.from(manager.getGroups().keys())).toEqual([
      "基础",
      "第三方C",
      "图表",
      "表单",
      "第三方A",
      "第三方B",
      "第三方E",
      "第三方D",
    ]);
  });

  it("内置分组 groupOrder 配置为 basic=10、form=11、chart=12、screen=13、3d=30", () => {
    expect(BUILTIN_GROUP_ORDER).toEqual([
      { key: "basic", order: 10 },
      { key: "form", order: 11 },
      { key: "chart", order: 12 },
      { key: "screen", order: 13 },
      { key: "3d", order: 30 },
    ]);

    const manager = new PluginManager();
    BUILTIN_GROUP_ORDER.forEach(({ key, order }) => {
      manager.defineGroup({ name: key, order });
      manager.register(
        createInfoPlugin(`${key}-1`, key, { groupOrder: order }),
        { builtin: true }
      );
    });
    manager.register(createInfoPlugin("ext-1", "第三方", { groupOrder: 0 }));

    expect(
      manager.getSortedGroups().map(({ name, order }) => [name, order])
    ).toEqual([
      ["basic", 10],
      ["form", 11],
      ["chart", 12],
      ["screen", 13],
      ["3d", 30],
      ["第三方", 101],
    ]);
  });

  it("负数 groupOrder / defineGroup order 按 0 处理", () => {
    const manager = new PluginManager();
    manager.register(createInfoPlugin("t-neg", "第三方负数", { groupOrder: -5 }));
    manager.register(createInfoPlugin("b1", "基础"), { builtin: true });
    manager.defineGroup({ name: "基础", order: -10 });

    expect(
      manager.getSortedGroups().map(({ name, order }) => [name, order])
    ).toEqual([
      ["基础", 0],
      ["第三方负数", 101],
    ]);
  });

  it("排序权重一致时按名称排序：组内 order 与分组 groupOrder 同级平局", () => {
    const manager = new PluginManager();
    // 故意逆序注册，确保不是按注册顺序
    manager.register(
      createInfoPlugin("id-c", "组D", { name: "组件C", order: 1, groupOrder: 1 })
    );
    manager.register(
      createInfoPlugin("id-a", "组D", { name: "组件A", order: 1, groupOrder: 1 })
    );
    manager.register(
      createInfoPlugin("id-b", "组D", { name: "组件B", order: 1, groupOrder: 1 })
    );
    // 同组 groupOrder 一致的分组：按名称排序（组A < 组B < 组C < 组D）
    manager.register(createInfoPlugin("b1", "组B", { groupOrder: 1 }));
    manager.register(createInfoPlugin("a1", "组A", { groupOrder: 1 }));
    manager.register(createInfoPlugin("c1", "组C", { groupOrder: 1 }));

    expect(
      manager.getByGroup("组D").map((plugin) => plugin.info.name)
    ).toEqual(["组件A", "组件B", "组件C"]);
    expect(Array.from(manager.getGroups().keys())).toEqual([
      "组A",
      "组B",
      "组C",
      "组D",
    ]);

    // defineGroup 指定 title 时按显示名称排序
    const titled = new PluginManager();
    titled.defineGroup({ name: "g-z", order: 5, title: "Alpha" });
    titled.defineGroup({ name: "g-a", order: 5, title: "Beta" });
    titled.register(createInfoPlugin("1", "g-z"));
    titled.register(createInfoPlugin("2", "g-a"));
    expect(titled.getSortedGroups().map((group) => group.title)).toEqual([
      "Alpha",
      "Beta",
    ]);
  });

  it("全局 setGroupOrder 优先级最高", () => {
    const manager = new PluginManager();
    manager.defineGroup({ name: "分组A", order: 50 });
    manager.register(createInfoPlugin("a1", "分组A", { groupOrder: 10 }));
    manager.register(createInfoPlugin("b1", "分组B", { groupOrder: 0 }));
    manager.register(createInfoPlugin("c1", "分组C", { groupOrder: 1 }));

    // A 由 defineGroup 固定为 50，B = 101+0，C = 101+1
    expect(Array.from(manager.getGroups().keys())).toEqual([
      "分组A",
      "分组B",
      "分组C",
    ]);

    manager.setGroupOrder(["分组C", "分组A"]);
    expect(Array.from(manager.getGroups().keys())).toEqual([
      "分组C",
      "分组A",
      "分组B",
    ]);

    manager.setGroupOrder([]);
    expect(Array.from(manager.getGroups().keys())).toEqual([
      "分组A",
      "分组B",
      "分组C",
    ]);
  });

  it("隐藏内置组件只影响组件库展示，不影响 shape 注册与获取", () => {
    const manager = new PluginManager();
    const onChange = vi.fn();
    manager.onChange(onChange);
    manager.register(createInfoPlugin("builtin-1", "基础"), { builtin: true });
    manager.register(createInfoPlugin("ext-1", "第三方"));
    onChange.mockClear();

    manager.setHideBuiltin(true);
    expect(manager.isBuiltinHidden()).toBe(true);
    expect(manager.isBuiltin("builtin-1")).toBe(true);
    expect(manager.get("builtin-1")).toBeTruthy();
    expect(manager.list()).toHaveLength(2);
    expect(Array.from(manager.getGroups().keys())).toEqual(["第三方"]);
    expect(manager.getByGroup("基础")).toHaveLength(0);
    expect(onChange).toHaveBeenCalledTimes(1);

    manager.setHideBuiltin(false);
    expect(manager.isBuiltinHidden()).toBe(false);
    expect(Array.from(manager.getGroups().keys())).toEqual(["基础", "第三方"]);
    expect(manager.getByGroup("基础")).toHaveLength(1);
  });

  it("隐藏内置分组：按 key 或显示名隐藏，仅影响组件栏展示，shape 仍注册", () => {
    const manager = new PluginManager();
    const onChange = vi.fn();
    manager.onChange(onChange);
    BUILTIN_GROUP_ORDER.forEach(({ key, order }) => {
      const group = translate(`plugins.${key}`);
      manager.defineGroup({ name: group, order });
      manager.register(createInfoPlugin(`${key}-1`, group), { builtin: true });
    });
    manager.register(createInfoPlugin("ext-1", "第三方", { groupOrder: 0 }));
    onChange.mockClear();

    manager.setHiddenGroups(["form", "3d"]);
    expect(manager.getHiddenGroups()).toEqual(["form", "3d"]);
    expect(manager.isGroupHidden("form")).toBe(true);
    expect(manager.isGroupHidden(translate("plugins.form"))).toBe(true);
    expect(manager.isGroupHidden("basic")).toBe(false);
    expect(manager.getSortedGroups().map((group) => group.name)).toEqual([
      translate("plugins.basic"),
      translate("plugins.chart"),
      translate("plugins.screen"),
      "第三方",
    ]);
    expect(manager.getByGroup(translate("plugins.form"))).toHaveLength(0);
    // shape 仍注册，已有画布可正常渲染
    expect(manager.get("form-1")).toBeTruthy();
    expect(manager.list()).toHaveLength(6);
    expect(onChange).toHaveBeenCalledTimes(1);

    // 相同设置不重复通知
    manager.setHiddenGroups(["form", "3d"]);
    expect(onChange).toHaveBeenCalledTimes(1);

    // 传空数组恢复全部分组
    manager.setHiddenGroups([]);
    expect(manager.getHiddenGroups()).toEqual([]);
    expect(manager.getSortedGroups().map((group) => group.name)).toEqual([
      translate("plugins.basic"),
      translate("plugins.form"),
      translate("plugins.chart"),
      translate("plugins.screen"),
      translate("plugins.3d"),
      "第三方",
    ]);
    expect(manager.getByGroup(translate("plugins.form"))).toHaveLength(1);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("隐藏内置分组：单个开关、显示名归一化、clear 重置", () => {
    const manager = new PluginManager();
    manager.defineGroup({ name: translate("plugins.basic"), order: 10 });
    manager.defineGroup({ name: translate("plugins.chart"), order: 12 });
    manager.register(
      createInfoPlugin("chart-1", translate("plugins.chart")),
      { builtin: true }
    );
    manager.register(createInfoPlugin("basic-1", translate("plugins.basic")), {
      builtin: true,
    });

    // 传显示名会归一化为 key，切换语言后依然生效
    manager.setGroupHidden(translate("plugins.chart"), true);
    expect(manager.getHiddenGroups()).toEqual(["chart"]);
    expect(manager.getSortedGroups().map((group) => group.name)).toEqual([
      translate("plugins.basic"),
    ]);

    manager.setGroupHidden("chart", false);
    expect(manager.isGroupHidden("chart")).toBe(false);
    expect(manager.getSortedGroups().map((group) => group.name)).toEqual([
      translate("plugins.basic"),
      translate("plugins.chart"),
    ]);

    manager.setGroupHidden("chart", true);
    manager.clear();
    expect(manager.getHiddenGroups()).toEqual([]);
  });

  it("兼容在插件对象顶层填写 order / groupOrder", () => {
    const plugin = definePlugin({
      info: { id: "ext-top", name: "外部组件", group: "第三方" },
      order: 3,
      groupOrder: 120,
      realMetaData: { shape: "shape-ext-top" },
      register: vi.fn(),
    } as unknown as IPlugin);

    expect(plugin.info.order).toBe(3);
    expect(plugin.info.groupOrder).toBe(120);
  });
});
