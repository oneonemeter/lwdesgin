import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import {
  MODEL_LAYER_MASK,
  resolveChillerState,
  type Canvas3DModelSettings,
  type ChillerState,
} from "./modelTypes";

/** 默认展示视角：约 45° 俯视 + 少量偏航，形成 3/4 立体视角（角度制） */
export const CHILLER_DEFAULT_VIEW = {
  /** 俯仰角（度），负值让顶面朝向观察者 */
  pitch: -45,
  /** 水平偏航角（度） */
  yaw: 25.7,
} as const;

/** 冷水机组视角限制 */
export const CHILLER_VIEW_LIMITS = {
  yaw: 180,
  pitch: [-85, 85] as const,
} as const;

/** 默认展示视角（弧度制） */
export const CHILLER_VIEW = {
  pitch: (CHILLER_DEFAULT_VIEW.pitch * Math.PI) / 180,
  yaw: (CHILLER_DEFAULT_VIEW.yaw * Math.PI) / 180,
} as const;

function toViewAngle(value: unknown, fallback: number): number {
  if (value === null || value === undefined || value === "") return fallback;
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/** 归一化视角水平角（度）：缺省回退默认值，并按 -180°–180° 环绕 */
export function normalizeChillerViewYaw(value: unknown): number {
  const raw = toViewAngle(value, CHILLER_DEFAULT_VIEW.yaw);
  const wrapped = ((((raw + 180) % 360) + 360) % 360) - 180;
  return Math.round(wrapped * 100) / 100;
}

/** 归一化视角俯仰角（度）：缺省回退默认值，并限制在 -85°–85° */
export function normalizeChillerViewPitch(value: unknown): number {
  const raw = toViewAngle(value, CHILLER_DEFAULT_VIEW.pitch);
  const clamped = Math.min(
    CHILLER_VIEW_LIMITS.pitch[1],
    Math.max(CHILLER_VIEW_LIMITS.pitch[0], raw)
  );
  return Math.round(clamped * 100) / 100;
}

interface ChillerPalette {
  body: Color3;
  vessel: Color3;
  accent: Color3;
  metal: Color3;
  bodyGlow: number;
  vesselGlow: number;
  accentGlow: number;
  /** 是否转动叶轮（运行状态） */
  spin: boolean;
  /** 发光节奏：0 静止，1 呼吸（运行），2 闪烁（报警） */
  pulse: 0 | 1 | 2;
}

const hex = (value: string) => Color3.FromHexString(value);

/**
 * 冷水机组四种状态配色，对应老旧 2D 图的四种外观：
 * 关（蓝色静止）、开（蓝色发光并转动）、故障（黄绿）、报警（红紫闪烁）。
 * 配色为受光材质基色，整体调亮避免正面受光不足时发黑。
 */
const CHILLER_PALETTES: Record<ChillerState, ChillerPalette> = {
  off: {
    body: hex("#5b96e0"),
    vessel: hex("#69a4ec"),
    accent: hex("#8fc6f7"),
    metal: hex("#96accd"),
    bodyGlow: 0.1,
    vesselGlow: 0.1,
    accentGlow: 0.18,
    spin: false,
    pulse: 0,
  },
  on: {
    body: hex("#4aa2ff"),
    vessel: hex("#58adff"),
    accent: hex("#a6e7ff"),
    metal: hex("#a9c8f2"),
    bodyGlow: 0.36,
    vesselGlow: 0.38,
    accentGlow: 0.95,
    spin: true,
    pulse: 1,
  },
  fault: {
    body: hex("#bcc63f"),
    vessel: hex("#c9d24f"),
    accent: hex("#eef584"),
    metal: hex("#a9b07c"),
    bodyGlow: 0.28,
    vesselGlow: 0.26,
    accentGlow: 0.72,
    spin: false,
    pulse: 0,
  },
  alarm: {
    body: hex("#d84a7d"),
    vessel: hex("#c73f6f"),
    accent: hex("#ff8ab4"),
    metal: hex("#c08c9f"),
    bodyGlow: 0.44,
    vesselGlow: 0.38,
    accentGlow: 0.95,
    spin: false,
    pulse: 2,
  },
};

function pulseFactor(pulse: ChillerPalette["pulse"], now: number) {
  if (pulse === 1) return 0.82 + 0.18 * Math.sin(now * 0.004);
  if (pulse === 2) return 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(now * 0.012));
  return 1;
}

function measureBounds(meshes: AbstractMesh[]) {
  let min: Vector3 | null = null;
  let max: Vector3 | null = null;
  meshes.forEach((mesh) => {
    if (!mesh.isVisible || mesh.getTotalVertices() <= 0) return;
    mesh.computeWorldMatrix(true);
    const box = mesh.getBoundingInfo().boundingBox;
    min = min ? Vector3.Minimize(min, box.minimumWorld) : box.minimumWorld.clone();
    max = max ? Vector3.Maximize(max, box.maximumWorld) : box.maximumWorld.clone();
  });
  if (!min || !max) return null;
  return { min, max };
}

export interface ChillerModelRuntime {
  /** 每帧同步状态配色与动画 */
  update(settings: Canvas3DModelSettings, now: number, dt: number): void;
  dispose(): void;
}

export interface ChillerModelOptions {
  /**
   * 是否应用默认的 45° 俯视展示角度。
   * 默认 true，用于画布内嵌模型；独立 3D 视口由相机控制视角时可传 false。
   */
  applyView?: boolean;
}

/**
 * 程序化生成冷水机组 3D 模型（无需外部 GLB 文件）。
 *
 * 结构参照冷水机组外观：底座滑撬、下部蒸发器筒体、上部冷凝器筒体、
 * 电机/压缩机、带叶片的风机叶轮、控制柜、连接管路与阀件。
 * 三个属性（开关、报警、故障）由外层按状态推导后驱动配色与动画。
 */
export function buildChillerModel(
  scene: Scene,
  parent: TransformNode,
  options: ChillerModelOptions = {}
): ChillerModelRuntime {
  const root = new TransformNode("canvas3d-chiller", scene);
  // 所有几何先挂在 geometry 下，测出包围盒后居中，再整体施加默认俯视角
  const geometry = new TransformNode("canvas3d-chiller-geometry", scene);
  geometry.parent = root;

  const createMaterial = (name: string) => {
    const material = new StandardMaterial(name, scene);
    material.specularColor = new Color3(0.5, 0.62, 0.8);
    material.specularPower = 56;
    material.emissiveColor = Color3.Black();
    return material;
  };
  const bodyMat = createMaterial("chiller-body-mat");
  const vesselMat = createMaterial("chiller-vessel-mat");
  const accentMat = createMaterial("chiller-accent-mat");
  const metalMat = createMaterial("chiller-metal-mat");

  const finish = <T extends Mesh>(
    mesh: T,
    material: StandardMaterial,
    parentNode: TransformNode = geometry
  ) => {
    mesh.material = material;
    mesh.parent = parentNode;
    mesh.layerMask = MODEL_LAYER_MASK;
    mesh.isPickable = false;
    return mesh;
  };

  const box = (
    name: string,
    material: StandardMaterial,
    position: [number, number, number],
    size: [number, number, number],
    parentNode: TransformNode = geometry
  ) => {
    const mesh = CreateBox(
      name,
      { width: size[0], height: size[1], depth: size[2] },
      scene
    );
    mesh.position.set(position[0], position[1], position[2]);
    return finish(mesh, material, parentNode);
  };

  const cylX = (
    name: string,
    material: StandardMaterial,
    position: [number, number, number],
    diameter: number,
    length: number,
    parentNode: TransformNode = geometry
  ) => {
    const mesh = CreateCylinder(
      name,
      { diameter, height: length, tessellation: 28 },
      scene
    );
    mesh.rotation.z = Math.PI / 2;
    mesh.position.set(position[0], position[1], position[2]);
    return finish(mesh, material, parentNode);
  };

  const cylY = (
    name: string,
    material: StandardMaterial,
    position: [number, number, number],
    diameter: number,
    length: number
  ) => {
    const mesh = CreateCylinder(
      name,
      { diameter, height: length, tessellation: 24 },
      scene
    );
    mesh.position.set(position[0], position[1], position[2]);
    return finish(mesh, material);
  };

  const ellipsoid = (
    name: string,
    material: StandardMaterial,
    position: [number, number, number],
    size: [number, number, number]
  ) => {
    const mesh = CreateSphere(
      name,
      {
        diameterX: size[0],
        diameterY: size[1],
        diameterZ: size[2],
        segments: 18,
      },
      scene
    );
    mesh.position.set(position[0], position[1], position[2]);
    return finish(mesh, material);
  };

  // 底座滑撬与支脚
  box("chiller-skid", metalMat, [0, -1.62, 0], [6.4, 0.26, 2.0]);
  box("chiller-foot-l", metalMat, [-2.55, -1.88, 0], [1.0, 0.24, 2.5]);
  box("chiller-foot-r", metalMat, [2.55, -1.88, 0], [1.0, 0.24, 2.5]);
  box("chiller-pillar-l", metalMat, [-2.05, -1.0, 0], [0.34, 1.2, 0.62]);
  box("chiller-pillar-r", metalMat, [2.05, -1.0, 0], [0.34, 1.2, 0.62]);

  // 下部蒸发器筒体
  cylX("chiller-evaporator", vesselMat, [0, -0.72, 0], 1.5, 4.9);
  ellipsoid("chiller-evaporator-cap-l", vesselMat, [-2.45, -0.72, 0], [
    0.56, 1.5, 1.5,
  ]);
  ellipsoid("chiller-evaporator-cap-r", vesselMat, [2.45, -0.72, 0], [
    0.56, 1.5, 1.5,
  ]);
  cylX("chiller-evaporator-flange-l", metalMat, [-1.55, -0.72, 0], 1.62, 0.1);
  cylX("chiller-evaporator-flange-r", metalMat, [1.55, -0.72, 0], 1.62, 0.1);
  cylX("chiller-evaporator-rim", metalMat, [2.68, -0.72, 0], 1.68, 0.1);
  cylX("chiller-evaporator-cover", bodyMat, [2.8, -0.72, 0], 1.56, 0.2);

  // 蒸发器左侧两个接管口
  ([-0.42, -1.02] as const).forEach((y, index) => {
    cylX(`chiller-left-nozzle-${index}`, metalMat, [-3.05, y, 0], 0.34, 0.85);
    cylX(`chiller-left-flange-${index}`, metalMat, [-2.95, y, 0], 0.46, 0.1);
  });

  // 上部冷凝器筒体与右侧双管口
  cylX("chiller-condenser", bodyMat, [1.85, 1.04, 0], 1.18, 2.1);
  ellipsoid("chiller-condenser-cap-l", bodyMat, [0.63, 1.04, 0], [
    0.46, 1.18, 1.18,
  ]);
  ellipsoid("chiller-condenser-cap-r", bodyMat, [3.07, 1.04, 0], [
    0.46, 1.18, 1.18,
  ]);
  cylX("chiller-condenser-flange-l", metalMat, [0.98, 1.04, 0], 1.3, 0.1);
  cylX("chiller-condenser-flange-r", metalMat, [2.72, 1.04, 0], 1.3, 0.1);
  cylX("chiller-condenser-cover", bodyMat, [3.25, 1.04, 0], 1.32, 0.2);
  ([1.28, 0.8] as const).forEach((y, index) => {
    cylX(`chiller-right-nozzle-${index}`, metalMat, [3.62, y, 0], 0.34, 0.56);
    cylX(`chiller-right-flange-${index}`, metalMat, [3.36, y, 0], 0.46, 0.1);
  });

  // 控制柜与面板、指示灯
  box("chiller-cabinet", bodyMat, [-1.9, 1.74, 0], [1.45, 1.05, 1.15]);
  box("chiller-cabinet-vent", metalMat, [-1.9, 2.31, 0], [0.9, 0.1, 0.7]);
  box("chiller-cabinet-panel", accentMat, [-1.99, 1.84, -0.6], [
    0.84, 0.42, 0.08,
  ]);
  ellipsoid("chiller-indicator", accentMat, [-2.36, 2.1, -0.58], [
    0.2, 0.2, 0.16,
  ]);

  // 电机、联轴轴、风机叶轮
  cylX("chiller-motor", bodyMat, [-1.35, 0.55, 0], 1.05, 1.1);
  ellipsoid("chiller-motor-cap", bodyMat, [-1.9, 0.55, 0], [0.36, 1.05, 1.05]);
  cylX("chiller-motor-flange", metalMat, [-1.8, 0.55, 0], 1.22, 0.12);
  box("chiller-motor-bracket", bodyMat, [-1.35, -0.1, 0], [0.9, 0.6, 0.8]);
  cylX("chiller-shaft", metalMat, [-0.6, 0.55, 0], 0.24, 0.55);
  cylX("chiller-impeller-rim-l", metalMat, [-0.35, 0.55, 0], 1.02, 0.07);
  cylX("chiller-impeller-rim-r", metalMat, [0.11, 0.55, 0], 1.02, 0.07);

  const spinNode = new TransformNode("chiller-impeller-spin", scene);
  spinNode.parent = geometry;
  spinNode.position.set(-0.12, 0.55, 0);
  cylX("chiller-impeller-hub", accentMat, [0, 0, 0], 0.28, 0.48, spinNode);

  const bladeCount = 12;
  for (let index = 0; index < bladeCount; index += 1) {
    const angle = (index / bladeCount) * Math.PI * 2;
    const blade = CreateBox(
      `chiller-impeller-blade-${index}`,
      { width: 0.36, height: 0.3, depth: 0.055 },
      scene
    );
    blade.position.set(0, Math.cos(angle) * 0.38, Math.sin(angle) * 0.38);
    blade.rotation.x = angle;
    finish(blade, metalMat, spinNode);
  }

  // 连接管路、阀件与接线盒
  cylY("chiller-riser", metalMat, [1.85, 0.26, -0.78], 0.3, 0.95);
  cylX("chiller-cross-pipe", metalMat, [1.3, 0.55, -0.78], 0.24, 0.85);
  cylY("chiller-valve-disc", metalMat, [1.85, -0.05, -0.8], 0.52, 0.1);
  cylY("chiller-valve-stem", metalMat, [1.85, 0.08, -0.8], 0.12, 0.28);
  box("chiller-junction-box", metalMat, [1.35, -0.05, -0.72], [
    0.62, 0.2, 0.34,
  ]);

  // 以几何中心为原点，保证模型与组件节点居中对齐
  const bounds = measureBounds(geometry.getChildMeshes(false));
  if (bounds) {
    const center = bounds.min.add(bounds.max).scale(0.5);
    geometry.position.set(-center.x, -center.y, -center.z);
  }
  // 默认约 45° 俯视的立体视角；独立 3D 视口由外层相机控制视角，模型保持正立
  const applyViewRotation = (settings?: Canvas3DModelSettings) => {
    if (options.applyView === false) return;
    const pitchRad =
      (normalizeChillerViewPitch(settings?.viewPitch) * Math.PI) / 180;
    const yawRad = (normalizeChillerViewYaw(settings?.viewYaw) * Math.PI) / 180;
    if (Math.abs(root.rotation.x - pitchRad) > 1e-6) root.rotation.x = pitchRad;
    if (Math.abs(root.rotation.y - yawRad) > 1e-6) root.rotation.y = yawRad;
  };
  applyViewRotation();
  root.parent = parent;

  let lastKey = "";
  const applyPalette = (state: ChillerState, now: number) => {
    const palette = CHILLER_PALETTES[state];
    const factor = pulseFactor(palette.pulse, now);
    const key = `${state}:${factor.toFixed(2)}`;
    if (key === lastKey) return;
    lastKey = key;
    bodyMat.diffuseColor = palette.body;
    vesselMat.diffuseColor = palette.vessel;
    accentMat.diffuseColor = palette.accent;
    metalMat.diffuseColor = palette.metal;
    bodyMat.emissiveColor = palette.body.scale(palette.bodyGlow * factor);
    vesselMat.emissiveColor = palette.vessel.scale(
      palette.vesselGlow * factor
    );
    accentMat.emissiveColor = palette.accent.scale(
      palette.accentGlow * factor
    );
    metalMat.emissiveColor = palette.metal.scale(0.08);
  };
  applyPalette("off", 0);

  return {
    update(settings, now, dt) {
      // 视角变化（属性面板或设计态拖动）立即生效，预览态保持记忆的视角
      applyViewRotation(settings);
      const state = resolveChillerState(settings);
      if (state === "on") {
        spinNode.rotation.x =
          (spinNode.rotation.x + dt * 4.2) % (Math.PI * 2);
      }
      applyPalette(state, now);
    },
    dispose() {
      lastKey = "";
    },
  };
}
