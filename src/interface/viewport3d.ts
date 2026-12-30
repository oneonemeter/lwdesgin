/** 3D 视口 X6 节点 shape */
export const VIEWPORT3D_SHAPE = "shape-viewport3d";
/** 冷水机组组件 shape（可直接拖入 3D 视口成为视口内模型） */
export const VIEWPORT3D_CHILLER_SHAPE = "shape-chiller";
/** 3D 视口中支持的模型类型：chiller 内置冷水机组，custom 为自定义地址模型 */
export type Viewport3DModelType = "chiller" | "custom";

/** 允许直接拖入 3D 视口的组件 shape → 视口模型类型 */
export const VIEWPORT3D_DROP_MODEL_TYPES: Readonly<
  Record<string, Viewport3DModelType>
> = {
  [VIEWPORT3D_CHILLER_SHAPE]: "chiller",
};

/** 判断组件 shape 是否可拖入 3D 视口，返回对应模型类型；不可拖入返回 null */
export function resolveViewport3DDropModelType(
  shape?: string | null
): Viewport3DModelType | null {
  if (!shape) return null;
  return VIEWPORT3D_DROP_MODEL_TYPES[shape] ?? null;
}

/** 视口落点映射到的场景 x/z 范围：以视口中心为原点 */
export const VIEWPORT3D_DROP_SPAN = { x: 9, z: 6 } as const;

const clampRatio = (value: number) => {
  const ratio = Number.isFinite(value) ? value : 0.5;
  return Math.min(1, Math.max(0, ratio));
};

/** 把视口内的相对落点（0–1，左上为原点）换算成场景 x/z 坐标 */
export function viewport3DDropPosition(ratioX: number, ratioY: number) {
  const x = (clampRatio(ratioX) - 0.5) * VIEWPORT3D_DROP_SPAN.x;
  const z = (clampRatio(ratioY) - 0.5) * VIEWPORT3D_DROP_SPAN.z;
  return { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
}

/** 3D 视口内模型数量默认上限（可在右侧属性面板调整） */
export const VIEWPORT3D_DEFAULT_MAX_MODELS = 64;
/** 3D 视口内模型数量可配置上限 */
export const VIEWPORT3D_MAX_MODELS_LIMIT = 512;
/** 兼容旧导出：默认模型数量上限 */
export const VIEWPORT3D_MAX_MODELS = VIEWPORT3D_DEFAULT_MAX_MODELS;

/** 归一化模型数量上限：默认 64，限制在 1–512 的整数 */
export function normalizeViewport3DMaxModels(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return VIEWPORT3D_DEFAULT_MAX_MODELS;
  return Math.min(
    VIEWPORT3D_MAX_MODELS_LIMIT,
    Math.max(1, Math.round(num))
  );
}

/** 3D 视口相机视角（保存在节点数据中，设计态调整后预览态沿用） */
export interface Viewport3DViewState {
  /** 相机水平方位角（弧度） */
  alpha: number;
  /** 相机俯仰角（弧度） */
  beta: number;
  /** 相机与观察目标的距离 */
  radius: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

/** 默认视角：斜上方 3/4 俯视 */
export const VIEWPORT3D_DEFAULT_VIEW: Viewport3DViewState = {
  alpha: -Math.PI / 2 + 0.58,
  beta: 1.02,
  radius: 12,
  targetX: 0,
  targetY: 1.7,
  targetZ: 0,
};

/** 视角参数限制：俯仰角、距离与观察目标范围 */
export const VIEWPORT3D_VIEW_LIMITS = {
  beta: [0.25, 1.45] as const,
  radius: [3.5, 42] as const,
  targetXZ: 60,
  targetY: [-20, 60] as const,
} as const;

function toViewNumber(value: unknown, fallback: number): number {
  if (value === null || value === undefined || value === "") return fallback;
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/** 归一化相机视角：缺省或非法值回退默认值，并限制俯仰、距离与目标点范围 */
export function normalizeViewport3DView(input: unknown): Viewport3DViewState {
  const source =
    input && typeof input === "object"
      ? (input as Partial<Record<keyof Viewport3DViewState, unknown>>)
      : {};
  const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));
  return {
    alpha: toViewNumber(source.alpha, VIEWPORT3D_DEFAULT_VIEW.alpha),
    beta: clamp(
      toViewNumber(source.beta, VIEWPORT3D_DEFAULT_VIEW.beta),
      VIEWPORT3D_VIEW_LIMITS.beta[0],
      VIEWPORT3D_VIEW_LIMITS.beta[1]
    ),
    radius: clamp(
      toViewNumber(source.radius, VIEWPORT3D_DEFAULT_VIEW.radius),
      VIEWPORT3D_VIEW_LIMITS.radius[0],
      VIEWPORT3D_VIEW_LIMITS.radius[1]
    ),
    targetX: clamp(
      toViewNumber(source.targetX, VIEWPORT3D_DEFAULT_VIEW.targetX),
      -VIEWPORT3D_VIEW_LIMITS.targetXZ,
      VIEWPORT3D_VIEW_LIMITS.targetXZ
    ),
    targetY: clamp(
      toViewNumber(source.targetY, VIEWPORT3D_DEFAULT_VIEW.targetY),
      VIEWPORT3D_VIEW_LIMITS.targetY[0],
      VIEWPORT3D_VIEW_LIMITS.targetY[1]
    ),
    targetZ: clamp(
      toViewNumber(source.targetZ, VIEWPORT3D_DEFAULT_VIEW.targetZ),
      -VIEWPORT3D_VIEW_LIMITS.targetXZ,
      VIEWPORT3D_VIEW_LIMITS.targetXZ
    ),
  };
}

/** 3D 视口中单个模型配置 */
export interface Viewport3DModelItem {
  id: string;
  name: string;
  type: Viewport3DModelType;
  /** 自定义模型地址（type 为 custom 时生效，支持 GLB / GLTF 等） */
  url: string;
  x: number;
  y: number;
  z: number;
  /** 绕 Y 轴旋转角度（deg） */
  rotationY: number;
  scale: number;
  power: boolean;
  alarm: boolean;
  fault: boolean;
}

export interface Viewport3DValues {
  models?: Viewport3DModelItem[];
  /** 模型数量上限，默认 64 */
  maxModels?: number;
  /** 相机视角：设计态调整后记忆，预览/运行态按该视角展示 */
  view?: Viewport3DViewState;
  /** 相机自动缓慢旋转（运行时） */
  autoRotate?: boolean;
  /** 是否显示地面网格 */
  showGrid?: boolean;
}

/** 模型中心默认离地高度，使底座落在地面网格上 */
export const VIEWPORT3D_DEFAULT_MODEL_Y = 2.2;

export function createViewport3DModel(
  index = 1,
  patch: Partial<Viewport3DModelItem> = {}
): Viewport3DModelItem {
  return {
    id: `model-${index}`,
    name: "",
    type: "chiller",
    url: "",
    x: 0,
    y: VIEWPORT3D_DEFAULT_MODEL_Y,
    z: 0,
    rotationY: 0,
    scale: 1,
    power: true,
    alarm: false,
    fault: false,
    ...patch,
  };
}

const toFiniteNumber = (value: unknown, fallback: number) => {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
};

/** 归一化模型列表：补齐默认字段、按上限截断、保证 id 唯一；空列表保持为空。 */
export function normalizeViewport3DModels(
  input: unknown,
  maxModels: number = VIEWPORT3D_DEFAULT_MAX_MODELS
): Viewport3DModelItem[] {
  const list = Array.isArray(input) ? input : [];
  if (!list.length) return [];
  const limit = normalizeViewport3DMaxModels(maxModels);

  const usedIds = new Set<string>();
  return list.slice(0, limit).map((raw, index) => {
    const source =
      raw && typeof raw === "object"
        ? (raw as Partial<Viewport3DModelItem>)
        : {};
    const base = createViewport3DModel(index + 1);
    let id =
      typeof source.id === "string" && source.id.trim()
        ? source.id.trim()
        : base.id;
    if (usedIds.has(id)) {
      let next = index + 1;
      while (usedIds.has(`model-${next}`)) next += 1;
      id = `model-${next}`;
    }
    usedIds.add(id);

    const type: Viewport3DModelType =
      source.type === "custom" ? "custom" : "chiller";

    return {
      ...base,
      id,
      name: typeof source.name === "string" ? source.name : base.name,
      type,
      url: typeof source.url === "string" ? source.url : base.url,
      x: toFiniteNumber(source.x, base.x),
      y: toFiniteNumber(source.y, base.y),
      z: toFiniteNumber(source.z, base.z),
      rotationY: toFiniteNumber(source.rotationY, base.rotationY),
      scale: Math.min(100, Math.max(0.05, toFiniteNumber(source.scale, 1))),
      power: source.power === true,
      alarm: source.alarm === true,
      fault: source.fault === true,
    };
  });
}

/** 生成视口模型列表中未占用的新 id（model-N） */
export function nextViewport3DModelId(
  models: Array<Pick<Viewport3DModelItem, "id">>
): string {
  const used = new Set(models.map((model) => model.id));
  let index = models.length + 1;
  while (used.has(`model-${index}`)) index += 1;
  return `model-${index}`;
}

export interface AppendViewport3DModelInput {
  type?: Viewport3DModelType;
  name?: string;
  url?: string;
  x?: number;
  z?: number;
  /** 模型数量上限，不传时使用默认上限 */
  maxModels?: number;
  patch?: Partial<Viewport3DModelItem>;
}

/**
 * 向视口模型列表追加一个模型（拖入 / 外部快捷添加）。
 * 返回新数组；已有模型数量达到上限时原样返回。
 */
export function appendViewport3DModel(
  models: Viewport3DModelItem[],
  input: AppendViewport3DModelInput = {}
): Viewport3DModelItem[] {
  const maxModels = normalizeViewport3DMaxModels(input.maxModels);
  const normalized = normalizeViewport3DModels(models, maxModels);
  if (normalized.length >= maxModels) return normalized;
  const added = createViewport3DModel(normalized.length + 1, {
    id: nextViewport3DModelId(normalized),
    name: input.name ?? "",
    type: input.type ?? "chiller",
    url: input.url ?? "",
    ...(input.x !== undefined ? { x: input.x } : {}),
    ...(input.z !== undefined ? { z: input.z } : {}),
    ...(input.patch ?? {}),
  });
  return normalizeViewport3DModels([...normalized, added], maxModels);
}

/** 更新指定模型的字段（如拖动后的 x/z），返回新的模型列表 */
export function updateViewport3DModelItem(
  models: Viewport3DModelItem[],
  id: string,
  patch: Partial<Viewport3DModelItem>
): Viewport3DModelItem[] {
  // 保持已有列表长度，避免修改单个模型时被默认上限截断
  const limit = Math.max(models.length, 1);
  return normalizeViewport3DModels(models, limit).map((model) =>
    model.id === id ? { ...model, ...patch, id: model.id } : model
  );
}

export function normalizeViewport3DValues(
  values?: Viewport3DValues | null
): Required<Viewport3DValues> {
  const maxModels = normalizeViewport3DMaxModels(values?.maxModels);
  return {
    models: normalizeViewport3DModels(values?.models, maxModels),
    maxModels,
    view: normalizeViewport3DView(values?.view),
    autoRotate: values?.autoRotate === true,
    showGrid: values?.showGrid !== false,
  };
}
