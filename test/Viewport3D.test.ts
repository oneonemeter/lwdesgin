import { describe, expect, it, vi } from "vitest";
import {
  appendViewport3DModel,
  createViewport3DModel,
  nextViewport3DModelId,
  normalizeViewport3DMaxModels,
  normalizeViewport3DModels,
  normalizeViewport3DValues,
  normalizeViewport3DView,
  resolveViewport3DDropModelType,
  updateViewport3DModelItem,
  VIEWPORT3D_DEFAULT_MAX_MODELS,
  VIEWPORT3D_DEFAULT_MODEL_Y,
  VIEWPORT3D_DEFAULT_VIEW,
  VIEWPORT3D_DROP_SPAN,
  VIEWPORT3D_MAX_MODELS,
  VIEWPORT3D_MAX_MODELS_LIMIT,
  VIEWPORT3D_VIEW_LIMITS,
  viewport3DDropPosition,
} from "/@/interface/viewport3d";
import {
  getSelectedViewport3DModel,
  setSelectedViewport3DModel,
  subscribeViewport3DModelSelection,
} from "/@/interface/viewport3dSelection";
import { readViewport3DSettings } from "/@/plugins/3d/viewport3d/settings";

describe("viewport3d 3D 视口配置", () => {
  it("默认值：视口默认没有模型，上限 64，网格开启、自动旋转关闭", () => {
    const settings = readViewport3DSettings(undefined);
    expect(settings.showGrid).toBe(true);
    expect(settings.autoRotate).toBe(false);
    expect(settings.models).toEqual([]);
    expect(settings.maxModels).toBe(VIEWPORT3D_DEFAULT_MAX_MODELS);
    expect(settings.view).toEqual(VIEWPORT3D_DEFAULT_VIEW);
    expect(VIEWPORT3D_DEFAULT_MAX_MODELS).toBe(64);
    expect(VIEWPORT3D_MAX_MODELS).toBe(VIEWPORT3D_DEFAULT_MAX_MODELS);
  });

  it("视角记忆：缺省回退默认视角，并限制俯仰、距离与目标点范围", () => {
    expect(normalizeViewport3DView(undefined)).toEqual(VIEWPORT3D_DEFAULT_VIEW);
    expect(normalizeViewport3DView(null)).toEqual(VIEWPORT3D_DEFAULT_VIEW);
    expect(normalizeViewport3DView("invalid")).toEqual(VIEWPORT3D_DEFAULT_VIEW);

    const saved = {
      alpha: 1.2,
      beta: 0.8,
      radius: 18,
      targetX: 2,
      targetY: 3,
      targetZ: -4,
    };
    expect(normalizeViewport3DView(saved)).toEqual(saved);

    const clamped = normalizeViewport3DView({
      alpha: "bad",
      beta: 99,
      radius: 0.1,
      targetX: 999,
      targetY: -999,
      targetZ: -999,
    });
    expect(clamped.alpha).toBe(VIEWPORT3D_DEFAULT_VIEW.alpha);
    expect(clamped.beta).toBe(VIEWPORT3D_VIEW_LIMITS.beta[1]);
    expect(clamped.radius).toBe(VIEWPORT3D_VIEW_LIMITS.radius[0]);
    expect(clamped.targetX).toBe(VIEWPORT3D_VIEW_LIMITS.targetXZ);
    expect(clamped.targetY).toBe(VIEWPORT3D_VIEW_LIMITS.targetY[0]);
    expect(clamped.targetZ).toBe(-VIEWPORT3D_VIEW_LIMITS.targetXZ);

    const values = normalizeViewport3DValues({
      view: { alpha: 2, beta: 1, radius: 20, targetX: 1, targetY: 2, targetZ: 3 },
    });
    expect(values.view).toEqual({
      alpha: 2,
      beta: 1,
      radius: 20,
      targetX: 1,
      targetY: 2,
      targetZ: 3,
    });
    expect(values.view).not.toBe(VIEWPORT3D_DEFAULT_VIEW);
  });

  it("归一化补齐缺失字段、限制缩放范围、保证 id 唯一", () => {
    const models = normalizeViewport3DModels([
      { id: "a", name: "机组1", x: "3", scale: 0 },
      { id: "a", scale: 999 },
      null,
    ]);
    expect(models).toHaveLength(3);
    expect(models[0]).toMatchObject({
      id: "a",
      name: "机组1",
      type: "chiller",
      url: "",
      x: 3,
      y: VIEWPORT3D_DEFAULT_MODEL_Y,
      z: 0,
      scale: 0.05,
    });
    // 重复 id 自动改名为未占用的 model-N
    expect(models[1].id).not.toBe("a");
    expect(models[1].scale).toBe(100);
    expect(models[2].id).toBe("model-3");
    expect(models[2].type).toBe("chiller");
    // 非数组或空数组返回空列表（默认无模型）
    expect(normalizeViewport3DModels([])).toEqual([]);
    expect(normalizeViewport3DModels(undefined)).toEqual([]);
    expect(normalizeViewport3DValues({ showGrid: false, autoRotate: true })).toMatchObject({
      showGrid: false,
      autoRotate: true,
      models: [],
    });
  });

  it("支持自定义地址模型类型并保留 url，未知类型回退为冷水机组", () => {
    const models = normalizeViewport3DModels([
      { id: "c1", type: "custom", url: "https://example.com/a.glb", power: true },
      { id: "c2", type: "unknown", url: "https://example.com/b.glb" },
    ]);
    expect(models[0]).toMatchObject({
      id: "c1",
      type: "custom",
      url: "https://example.com/a.glb",
    });
    expect(models[1]).toMatchObject({
      id: "c2",
      type: "chiller",
      url: "https://example.com/b.glb",
    });
  });

  it("模型数量上限：默认 64，可配置为 1–512 的整数", () => {
    expect(normalizeViewport3DMaxModels(undefined)).toBe(64);
    expect(normalizeViewport3DMaxModels(Number.NaN)).toBe(64);
    expect(normalizeViewport3DMaxModels(0)).toBe(1);
    expect(normalizeViewport3DMaxModels(-5)).toBe(1);
    expect(normalizeViewport3DMaxModels(9999)).toBe(
      VIEWPORT3D_MAX_MODELS_LIMIT
    );
    expect(normalizeViewport3DMaxModels(100.4)).toBe(100);

    const list = Array.from({ length: 80 }, (_, index) =>
      createViewport3DModel(index + 1, { id: `m-${index}` })
    );
    expect(normalizeViewport3DModels(list)).toHaveLength(64);
    expect(normalizeViewport3DModels(list, 100)).toHaveLength(80);
    expect(normalizeViewport3DModels(list, 12)).toHaveLength(12);
    const values = normalizeViewport3DValues({
      models: list,
      maxModels: 10,
    });
    expect(values.maxModels).toBe(10);
    expect(values.models).toHaveLength(10);
  });

  it("createViewport3DModel 支持局部覆盖并保持独立对象", () => {
    const first = createViewport3DModel(2, { x: 7, power: false });
    const second = createViewport3DModel(2);
    expect(first).toMatchObject({
      id: "model-2",
      x: 7,
      power: false,
      url: "",
      type: "chiller",
    });
    expect(second).toMatchObject({ id: "model-2", x: 0, power: true });
    expect(first).not.toBe(second);
  });

  it("拖入模型：只接受冷水机组组件 shape", () => {
    expect(resolveViewport3DDropModelType("shape-chiller")).toBe("chiller");
    expect(resolveViewport3DDropModelType("image")).toBeNull();
    expect(resolveViewport3DDropModelType("shape-viewport3d")).toBeNull();
    expect(resolveViewport3DDropModelType(undefined)).toBeNull();
  });

  it("落点换算：视口中心为原点，边界夹紧到场景范围", () => {
    expect(viewport3DDropPosition(0.5, 0.5)).toEqual({ x: 0, z: 0 });
    expect(viewport3DDropPosition(1, 1)).toEqual({
      x: VIEWPORT3D_DROP_SPAN.x / 2,
      z: VIEWPORT3D_DROP_SPAN.z / 2,
    });
    expect(viewport3DDropPosition(-2, 3)).toEqual({
      x: -VIEWPORT3D_DROP_SPAN.x / 2,
      z: VIEWPORT3D_DROP_SPAN.z / 2,
    });
    expect(viewport3DDropPosition(Number.NaN, Number.NaN)).toEqual({
      x: 0,
      z: 0,
    });
  });

  it("追加模型：空列表从 model-1 开始，新模型 id 唯一并带上落点位置", () => {
    expect(nextViewport3DModelId([])).toBe("model-1");

    const emptyAdded = appendViewport3DModel([], { name: "首个机组" });
    expect(emptyAdded).toHaveLength(1);
    expect(emptyAdded[0]).toMatchObject({
      id: "model-1",
      name: "首个机组",
      x: 0,
      z: 0,
    });

    const existing = [
      createViewport3DModel(1, { name: "机组A" }),
      createViewport3DModel(2, { id: "model-2" }),
    ];
    expect(nextViewport3DModelId(existing)).toBe("model-3");
    expect(nextViewport3DModelId([{ id: "model-1" }])).toBe("model-2");

    const models = appendViewport3DModel(existing, {
      type: "chiller",
      name: "冷水机组",
      x: 2.5,
      z: -1.5,
    });
    expect(models).toHaveLength(3);
    expect(models[0]).toMatchObject({ id: "model-1", name: "机组A" });
    expect(models[2]).toMatchObject({
      id: "model-3",
      name: "冷水机组",
      type: "chiller",
      url: "",
      x: 2.5,
      z: -1.5,
      y: VIEWPORT3D_DEFAULT_MODEL_Y,
      power: true,
    });
    // 新模型与已有模型互不共享引用
    expect(models[2]).not.toBe(existing[0]);

    // 支持自定义地址模型
    const custom = appendViewport3DModel([], {
      type: "custom",
      name: "外部模型",
      url: "https://example.com/model.glb",
    });
    expect(custom[0]).toMatchObject({
      type: "custom",
      url: "https://example.com/model.glb",
    });

    // 按自定义上限截断
    const capped = appendViewport3DModel(existing, {
      name: "多余",
      maxModels: 2,
    });
    expect(capped).toHaveLength(2);
    expect(capped.some((model) => model.name === "多余")).toBe(false);

    // 默认上限 64
    const full = Array.from({ length: VIEWPORT3D_MAX_MODELS }, (_, index) =>
      createViewport3DModel(index + 1, { id: `m-${index}` })
    );
    const cappedDefault = appendViewport3DModel(full, { name: "多余" });
    expect(cappedDefault).toHaveLength(VIEWPORT3D_MAX_MODELS);
    expect(cappedDefault.some((model) => model.name === "多余")).toBe(false);
  });

  it("更新模型：只修改目标模型字段，其它模型与字段保持不变", () => {
    const models = [
      createViewport3DModel(1, { name: "机组A" }),
      createViewport3DModel(2, { id: "model-b", name: "机组B", x: 3 }),
    ];
    const next = updateViewport3DModelItem(models, "model-b", {
      x: -2.5,
      z: 1.25,
    });
    expect(next).toHaveLength(2);
    expect(next[0]).toMatchObject({ id: "model-1", name: "机组A", x: 0, z: 0 });
    expect(next[1]).toMatchObject({
      id: "model-b",
      name: "机组B",
      x: -2.5,
      z: 1.25,
      y: VIEWPORT3D_DEFAULT_MODEL_Y,
    });
    // 不存在的 id 不改变列表内容
    const unchanged = updateViewport3DModelItem(models, "missing", { x: 9 });
    expect(unchanged.map((model) => model.id)).toEqual(["model-1", "model-b"]);
    expect(unchanged[1].x).toBe(3);

    // 超过默认上限的列表在更新单个模型时不应被截断
    const many = Array.from({ length: 80 }, (_, index) =>
      createViewport3DModel(index + 1, { id: `m-${index}` })
    );
    const updated = updateViewport3DModelItem(many, "m-79", { x: 6 });
    expect(updated).toHaveLength(80);
    expect(updated[79].x).toBe(6);
  });

  it("模型选中状态：按视口节点保存并通知订阅者", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeViewport3DModelSelection("node-1", listener);
    expect(getSelectedViewport3DModel("node-1")).toBeNull();

    setSelectedViewport3DModel("node-1", "model-2");
    expect(getSelectedViewport3DModel("node-1")).toBe("model-2");
    expect(listener).toHaveBeenCalledTimes(1);

    // 重复设置相同值不重复通知
    setSelectedViewport3DModel("node-1", "model-2");
    expect(listener).toHaveBeenCalledTimes(1);

    // 不同节点互不影响
    expect(getSelectedViewport3DModel("node-2")).toBeNull();

    setSelectedViewport3DModel("node-1", null);
    expect(getSelectedViewport3DModel("node-1")).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    setSelectedViewport3DModel("node-1", "model-3");
    expect(listener).toHaveBeenCalledTimes(2);
    setSelectedViewport3DModel("node-1", null);
  });
});
