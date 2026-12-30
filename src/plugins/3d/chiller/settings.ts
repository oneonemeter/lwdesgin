import type {
  Canvas3DModelSettings,
  Canvas3DModelStatus,
  ChillerState,
} from "/@/components/canvas3d/modelTypes";
import { resolveChillerState } from "/@/components/canvas3d/modelTypes";
import {
  normalizeChillerViewPitch,
  normalizeChillerViewYaw,
} from "/@/components/canvas3d/chillerModel";

/** 冷水机组组件保存在 node.data.values 中的纯值字段。 */
export interface ChillerValues {
  /** 开关：仅决定开/关；报警、故障独立于开关 */
  power?: boolean;
  /** 报警 */
  alarm?: boolean;
  /** 故障 */
  fault?: boolean;
  /** 是否自动旋转 */
  autoRotate?: boolean;
  /** 模型缩放 */
  modelScale?: number;
  /** 视角水平旋转角（度），设计态调整后记忆，预览态沿用 */
  viewYaw?: number;
  /** 视角俯仰角（度），设计态调整后记忆，预览态沿用 */
  viewPitch?: number;
}

export type ChillerSettings = Canvas3DModelSettings;
export type ChillerStatus = Canvas3DModelStatus;
export type { ChillerState };

/** 内置冷水机组预设标识 */
export const CHILLER_PRESET = "chiller" as const;

/** 把 node.data.values 归一化为外层 3D 环境使用的纯值设置。 */
export function readChillerSettings(
  values?: ChillerValues | null
): ChillerSettings {
  const scale = Number(values?.modelScale);
  return {
    url: "",
    preset: CHILLER_PRESET,
    autoRotate: values?.autoRotate === true,
    rotateSpeed: 0.45,
    scale: Number.isFinite(scale) ? Math.max(0.01, scale) : 1,
    playAnimation: true,
    power: values?.power === true,
    alarm: values?.alarm === true,
    fault: values?.fault === true,
    viewYaw: normalizeChillerViewYaw(values?.viewYaw),
    viewPitch: normalizeChillerViewPitch(values?.viewPitch),
  };
}

/** 读取三个属性后推导当前显示状态（报警 > 故障 > 开/关）。 */
export function getChillerState(values?: ChillerValues | null): ChillerState {
  return resolveChillerState({
    power: values?.power === true,
    alarm: values?.alarm === true,
    fault: values?.fault === true,
  });
}
