/**
 * 模型相机使用的图层；背景场景使用图层 1。
 */
export const MODEL_LAYER_MASK = 2;

/** 内置模型类型：chiller 表示使用程序化冷水机组模型，忽略 url。 */
export type Canvas3DModelPreset = "chiller";

/** 外层 3D 环境中单个模型的设置（由 3D 组件属性转换为纯值）。 */
export interface Canvas3DModelSettings {
  url: string;
  autoRotate: boolean;
  rotateSpeed: number;
  scale: number;
  playAnimation: boolean;
  /** 内置模型类型；不填时按 url 加载 GLB/GLTF */
  preset?: Canvas3DModelPreset;
  /** 冷水机组：开关（与报警、故障相互独立） */
  power?: boolean;
  /** 冷水机组：报警 */
  alarm?: boolean;
  /** 冷水机组：故障 */
  fault?: boolean;
  /** 模型视角水平旋转角（度），不填使用默认视角 */
  viewYaw?: number;
  /** 模型视角俯仰角（度），不填使用默认视角 */
  viewPitch?: number;
}

/** 冷水机组四种显示状态 */
export type ChillerState = "alarm" | "fault" | "on" | "off";

/**
 * 由三个独立属性推导冷水机组显示状态：
 * - 报警、故障独立于开关，开关为关时仍可显示报警/故障；
 * - 报警优先级高于故障；
 * - 无报警、无故障时，由开关决定开/关。
 */
export function resolveChillerState(
  settings: Pick<Canvas3DModelSettings, "power" | "alarm" | "fault">
): ChillerState {
  if (settings.alarm) return "alarm";
  if (settings.fault) return "fault";
  return settings.power ? "on" : "off";
}

/** 模型在画布视口中的位置与尺寸（X6 本地像素坐标）。 */
export interface Canvas3DModelPlacement {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Canvas3DModelStatus {
  loading: boolean;
  progress: number;
  demo?: boolean;
  error?: string;
  errorDetail?: string;
}

/**
 * 3D 模型组件向外层 3D 环境注册的模型描述。
 * 环境每帧读取 getSettings/getPlacement，因此节点移动、缩放、属性修改会立即反映。
 */
export interface Canvas3DModelDescriptor {
  id: string;
  getSettings: () => Canvas3DModelSettings;
  getPlacement: () => Canvas3DModelPlacement | null;
  onStatus?: (status: Canvas3DModelStatus) => void;
}
