import type { Scene } from "@babylonjs/core/scene";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import { Camera as BabylonCamera } from "@babylonjs/core/Cameras/camera";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import "@babylonjs/loaders/glTF";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type {
  Canvas3DModelDescriptor,
  Canvas3DModelPlacement,
  Canvas3DModelSettings,
  Canvas3DModelStatus,
} from "./modelTypes";
import { MODEL_LAYER_MASK } from "./modelTypes";
import {
  buildChillerModel,
  type ChillerModelRuntime,
} from "./chillerModel";
import { translate } from "/@/utils/translate";

export { MODEL_LAYER_MASK };

/** 内置冷水机组模型的加载键，与模型 URL 区分 */
const CHILLER_PRESET_KEY = "@builtin:chiller";
const UNITS_PER_PIXEL = 0.01;

interface Bounds {
  min: Vector3;
  max: Vector3;
}

interface ModelRuntime {
  descriptor: Canvas3DModelDescriptor;
  placementRoot: TransformNode;
  contentRoot: TransformNode | null;
  baseSize: Vector3 | null;
  /** 内置冷水机组运行时（preset=chiller 时存在） */
  chiller: ChillerModelRuntime | null;
  animations: AnimationGroup[];
  animationPlaying: boolean;
  requestedUrl: string | undefined;
  pendingUrl: string | undefined;
  pendingSince: number;
  loadToken: number;
  disposed: boolean;
  status: Canvas3DModelStatus;
  statusKey: string;
}

function describeLoadError(error: unknown, url: string): { message: string; detail: string } {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const text = raw.toLowerCase();
  let reason = translate("canvas3d.modelLoadFailedUrl");
  if (/404|not found|notfound/.test(text)) {
    reason = translate("canvas3d.modelNotFound");
  } else if (
    /cors|access-control|failed to fetch|networkerror|network error|load failed|econnrefused/.test(
      text
    )
  ) {
    reason = translate("canvas3d.modelNetworkError");
  } else if (/timeout|timed out/.test(text)) {
    reason = translate("canvas3d.modelTimeout");
  } else if (/no plugin|plugin.*not|unsupported|unknown extension|invalid extension/.test(text)) {
    reason = translate("canvas3d.modelUnsupported");
  } else if (/parse|invalid|unexpected token|json|corrupt|malformed|gltf/.test(text)) {
    reason = translate("canvas3d.modelParseError");
  }
  let fileName: string;
  try {
    const clean = (url || "").split("#")[0].split("?")[0];
    fileName = decodeURIComponent(clean.split("/").filter(Boolean).pop() ?? "");
  } catch {
    fileName = "";
  }
  const message = fileName
    ? translate("canvas3d.modelLoadFailed", { fileName, reason })
    : translate("canvas3d.modelLoadFailedShort", { reason });
  const detail = raw.replace(/\s+/g, " ").trim();
  return {
    message,
    detail: detail.length > 180 ? `${detail.slice(0, 177)}…` : detail,
  };
}

function measure(meshes: AbstractMesh[]): Bounds | null {
  let min: Vector3 | null = null;
  let max: Vector3 | null = null;
  meshes.forEach((mesh) => {
    // 注意：此处不能用 isEnabled() 判断。测量时 placementRoot 可能尚未启用，
    // 若按 isEnabled() 跳过会导致尺寸测不出来（baseSize 退化为 1，模型被放大）。
    if (!mesh.isVisible || mesh.getTotalVertices() <= 0) return;
    mesh.computeWorldMatrix(true);
    const box = mesh.getBoundingInfo().boundingBox;
    min = min ? Vector3.Minimize(min, box.minimumWorld) : box.minimumWorld.clone();
    max = max ? Vector3.Maximize(max, box.maximumWorld) : box.maximumWorld.clone();
  });
  if (!min || !max) return null;
  return { min, max };
}

/** 内容节点内简单示例模型；未填写地址或加载失败时保证组件有可见内容。 */
function buildDemo(parent: TransformNode, scene: Scene) {
  const material = new StandardMaterial("canvas3d-demo-mat", scene);
  material.diffuseColor = Color3.FromHexString("#4f9cff");
  material.emissiveColor = new Color3(0.08, 0.18, 0.36);
  const box = CreateBox("canvas3d-demo-box", { size: 1 }, scene);
  box.material = material;
  box.parent = parent;
  const ringMaterial = new StandardMaterial("canvas3d-demo-ring-mat", scene);
  ringMaterial.emissiveColor = Color3.FromHexString("#51e9ff");
  ringMaterial.disableLighting = true;
  const ring = CreateTorus(
    "canvas3d-demo-ring",
    { diameter: 1.6, thickness: 0.06, tessellation: 48 },
    scene
  );
  ring.material = ringMaterial;
  ring.parent = parent;
}

/**
 * 外层 3D 环境中的模型图层。
 * 所有 3D 组件共享同一个 Babylon Scene 和一个模型相机，不再各自创建 Engine/Scene。
 */
export class Canvas3DModelLayer {
  private scene: Scene;

  private camera: TargetCamera;

  private overlayCanvas: HTMLCanvasElement;

  private models = new Map<string, ModelRuntime>();

  private lastUpdate = 0;

  constructor(scene: Scene, overlayCanvas: HTMLCanvasElement) {
    this.scene = scene;
    this.overlayCanvas = overlayCanvas;
    this.camera = new TargetCamera(
      "canvas3d-model-camera",
      new Vector3(0, 0, -50),
      scene
    );
    this.camera.setTarget(Vector3.Zero());
    this.camera.minZ = 0.1;
    this.camera.maxZ = 500;
    this.camera.mode = BabylonCamera.ORTHOGRAPHIC_CAMERA;
    this.camera.layerMask = MODEL_LAYER_MASK;
    this.updateCamera();
  }

  /** 供背景场景和视图层共用的模型相机的类型查询 */
  getCamera(): Camera {
    return this.camera;
  }

  addModel(descriptor: Canvas3DModelDescriptor) {
    this.removeModel(descriptor.id);
    const placementRoot = new TransformNode(
      `canvas3d-model-root-${descriptor.id}`,
      this.scene
    );
    placementRoot.rotationQuaternion = null;
    placementRoot.setEnabled(false);
    this.models.set(descriptor.id, {
      descriptor,
      placementRoot,
      contentRoot: null,
      baseSize: null,
      chiller: null,
      animations: [],
      animationPlaying: false,
      requestedUrl: undefined,
      pendingUrl: undefined,
      pendingSince: 0,
      loadToken: 0,
      disposed: false,
      status: { loading: true, progress: 0, demo: false },
      statusKey: "",
    });
  }

  removeModel(id: string) {
    const entry = this.models.get(id);
    if (!entry) return;
    entry.disposed = true;
    entry.loadToken += 1;
    this.disposeContent(entry);
    try {
      entry.placementRoot.dispose(false, true);
    } catch {
      // ignore
    }
    this.models.delete(id);
  }

  dispose() {
    Array.from(this.models.keys()).forEach((id) => this.removeModel(id));
    try {
      this.camera.dispose();
    } catch {
      // ignore
    }
  }

  /** 每帧同步模型设置、加载状态、自动旋转和节点位置 */
  update() {
    const now = performance.now();
    if (now - this.lastUpdate < 4) return;
    const dt = Math.min(now - this.lastUpdate, 100) / 1000;
    this.lastUpdate = now;
    this.updateCamera();

    this.models.forEach((entry) => {
      if (entry.disposed) return;
      const settings = entry.descriptor.getSettings();
      const url =
        settings.preset === "chiller"
          ? CHILLER_PRESET_KEY
          : String(settings.url ?? "").trim();
      if (entry.pendingUrl !== url) {
        entry.pendingUrl = url;
        entry.pendingSince = now;
      }
      const initialLoad = entry.requestedUrl === undefined;
      const debouncedLoad =
        now - entry.pendingSince >= 450 && entry.pendingUrl !== entry.requestedUrl;
      if (initialLoad || debouncedLoad) {
        entry.requestedUrl = entry.pendingUrl;
        void this.loadModel(entry, entry.pendingUrl ?? "");
      }

      if (
        entry.contentRoot &&
        entry.animations.length > 0 &&
        entry.animationPlaying !== settings.playAnimation
      ) {
        entry.animationPlaying = settings.playAnimation;
        entry.animations.forEach((group) => {
          try {
            if (settings.playAnimation) group.play(true);
            else group.pause();
          } catch {
            // ignore
          }
        });
      }

      if (entry.contentRoot && settings.autoRotate) {
        entry.contentRoot.rotation.y += settings.rotateSpeed * dt;
      }

      if (entry.chiller) {
        entry.chiller.update(settings, now, dt);
      }

      const placement = entry.descriptor.getPlacement();
      if (placement && entry.contentRoot && entry.baseSize) {
        entry.placementRoot.setEnabled(true);
        this.applyPlacement(entry, placement, settings.scale);
      } else {
        entry.placementRoot.setEnabled(false);
      }
    });
  }

  private updateCamera() {
    const width = this.overlayCanvas.clientWidth;
    const height = this.overlayCanvas.clientHeight;
    if (!width || !height) return;
    const worldWidth = width * UNITS_PER_PIXEL;
    const worldHeight = height * UNITS_PER_PIXEL;
    this.camera.orthoLeft = -worldWidth / 2;
    this.camera.orthoRight = worldWidth / 2;
    this.camera.orthoTop = worldHeight / 2;
    this.camera.orthoBottom = -worldHeight / 2;
  }

  private applyPlacement(
    entry: ModelRuntime,
    placement: Canvas3DModelPlacement,
    modelScale: number
  ) {
    const root = entry.placementRoot;
    const content = entry.contentRoot;
    const baseSize = entry.baseSize;
    if (!content || !baseSize) return;
    const canvasWidth = this.overlayCanvas.clientWidth || 1;
    const canvasHeight = this.overlayCanvas.clientHeight || 1;
    root.position.set(
      (placement.x - canvasWidth / 2) * UNITS_PER_PIXEL,
      (canvasHeight / 2 - placement.y) * UNITS_PER_PIXEL,
      0
    );
    const desiredWidth = Math.max(0.05, placement.width * UNITS_PER_PIXEL * 0.85);
    const desiredHeight = Math.max(0.05, placement.height * UNITS_PER_PIXEL * 0.85);
    const fit = Math.min(
      desiredWidth / Math.max(baseSize.x, 0.001),
      desiredHeight / Math.max(baseSize.y, 0.001)
    );
    content.scaling.setAll(Math.max(0.001, fit * Math.max(0.01, modelScale)));
  }

  private async loadModel(entry: ModelRuntime, rawUrl: string) {
    if (entry.disposed) return;
    const url = rawUrl.trim();
    const token = (entry.loadToken += 1);
    this.disposeContent(entry);
    this.setStatus(entry, {
      loading: true,
      progress: 0,
      demo: false,
      error: undefined,
      errorDetail: undefined,
    });

    if (url === CHILLER_PRESET_KEY) {
      this.showChiller(entry);
      return;
    }

    if (!url) {
      this.showDemo(entry);
      return;
    }

    try {
      const result = await ImportMeshAsync(url, this.scene, {
        onProgress: (event) => {
          if (entry.disposed || token !== entry.loadToken) return;
          const progress =
            event.lengthComputable && event.total > 0
              ? Math.min(1, event.loaded / event.total)
              : 0;
          this.setStatus(entry, { loading: true, progress, demo: false });
        },
      });
      if (entry.disposed || token !== entry.loadToken) {
        result.meshes.forEach((mesh) => mesh.dispose(false, true));
        result.transformNodes.forEach((node) => node.dispose());
        return;
      }
      const content = new TransformNode(
        `canvas3d-model-content-${entry.descriptor.id}`,
        this.scene
      );
      content.parent = entry.placementRoot;
      const offsetRoot = new TransformNode(
        `canvas3d-model-offset-${entry.descriptor.id}`,
        this.scene
      );
      offsetRoot.parent = content;
      const roots = new Set<TransformNode>();
      const collect = (node: AbstractMesh | TransformNode) => {
        let current: TransformNode | null = node as TransformNode;
        while (current.parent) current = current.parent as TransformNode;
        if (current && current !== content) roots.add(current);
      };
      result.meshes.forEach(collect);
      result.transformNodes.forEach(collect);
      roots.forEach((root) => root.setParent(offsetRoot));
      const bounds = measure(content.getChildMeshes(false));
      if (bounds) {
        const center = bounds.min.add(bounds.max).scale(0.5);
        const size = bounds.max.subtract(bounds.min);
        offsetRoot.position.set(-center.x, -center.y, -center.z);
        content.computeWorldMatrix(true);
        entry.baseSize = size;
      } else {
        entry.baseSize = new Vector3(1, 1, 1);
      }
      content.getChildMeshes(false).forEach((mesh) => {
        mesh.layerMask = MODEL_LAYER_MASK;
        mesh.isPickable = false;
      });
      entry.contentRoot = content;
      entry.animations = result.animationGroups ?? [];
      entry.animationPlaying = true;
      entry.animations.forEach((group) => {
        try {
          group.play(true);
        } catch {
          // ignore
        }
      });
      this.setStatus(entry, {
        loading: false,
        progress: 1,
        demo: false,
        error: undefined,
        errorDetail: undefined,
      });
    } catch (error) {
      if (entry.disposed || token !== entry.loadToken) return;
      const { message, detail } = describeLoadError(error, url);
      this.showDemo(entry);
      this.setStatus(entry, {
        loading: false,
        progress: 0,
        demo: true,
        error: message,
        errorDetail: detail,
      });
    }
  }

  /** 内置程序化冷水机组模型（无需外部模型文件） */
  private showChiller(entry: ModelRuntime) {
    if (entry.disposed) return;
    const content = new TransformNode(
      `canvas3d-model-chiller-${entry.descriptor.id}`,
      this.scene
    );
    content.parent = entry.placementRoot;
    const chiller = buildChillerModel(this.scene, content);
    const bounds = measure(content.getChildMeshes(false));
    entry.baseSize = bounds
      ? bounds.max.subtract(bounds.min)
      : new Vector3(1, 1, 1);
    entry.contentRoot = content;
    entry.chiller = chiller;
    entry.animations = [];
    entry.animationPlaying = false;
    this.setStatus(entry, {
      loading: false,
      progress: 1,
      demo: false,
      error: undefined,
      errorDetail: undefined,
    });
  }

  private showDemo(entry: ModelRuntime) {
    if (entry.disposed) return;
    const content = new TransformNode(
      `canvas3d-model-demo-${entry.descriptor.id}`,
      this.scene
    );
    content.parent = entry.placementRoot;
    buildDemo(content, this.scene);
    content.getChildMeshes(false).forEach((mesh) => {
      mesh.layerMask = MODEL_LAYER_MASK;
      mesh.isPickable = false;
    });
    const bounds = measure(content.getChildMeshes(false));
    if (bounds) {
      const size = bounds.max.subtract(bounds.min);
      entry.baseSize = size;
    } else {
      entry.baseSize = new Vector3(1, 1, 1);
    }
    entry.contentRoot = content;
    entry.animations = [];
    entry.animationPlaying = false;
    this.setStatus(entry, {
      loading: false,
      progress: 0,
      demo: true,
      error: undefined,
      errorDetail: undefined,
    });
  }

  private disposeContent(entry: ModelRuntime) {
    entry.chiller?.dispose();
    entry.chiller = null;
    entry.animations.forEach((group) => {
      try {
        group.stop();
        group.dispose();
      } catch {
        // ignore
      }
    });
    entry.animations = [];
    entry.animationPlaying = false;
    if (entry.contentRoot) {
      try {
        entry.contentRoot.dispose(false, true);
      } catch {
        // ignore
      }
      entry.contentRoot = null;
    }
    entry.baseSize = null;
  }

  private setStatus(entry: ModelRuntime, patch: Partial<Canvas3DModelStatus>) {
    if (entry.disposed) return;
    const next = { ...entry.status, ...patch };
    const key = JSON.stringify(next);
    if (key === entry.statusKey) return;
    entry.status = next;
    entry.statusKey = key;
    entry.descriptor.onStatus?.(next);
  }
}
