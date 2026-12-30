import { useEffect, useRef, useState } from "react";
import type { Node } from "@antv/x6";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import "@babylonjs/core/Culling/ray";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import "@babylonjs/loaders/glTF";
import {
  buildChillerModel,
  type ChillerModelRuntime,
} from "/@/components/canvas3d/chillerModel";
import { createEnvironmentTexture } from "/@/components/canvas3d/environmentTexture";
import {
  MODEL_LAYER_MASK,
  type Canvas3DModelSettings,
} from "/@/components/canvas3d/modelTypes";
import {
  normalizeViewport3DValues,
  normalizeViewport3DView,
  resolveViewport3DDropModelType,
  updateViewport3DModelItem,
  VIEWPORT3D_DEFAULT_VIEW,
  VIEWPORT3D_VIEW_LIMITS,
  type Viewport3DModelItem,
  type Viewport3DValues,
  type Viewport3DViewState,
} from "/@/interface/viewport3d";
import {
  getSelectedViewport3DModel,
  setSelectedViewport3DModel,
  subscribeViewport3DModelSelection,
} from "/@/interface/viewport3dSelection";
import { GraphCellEvent } from "/@/common/constants";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import { translate } from "/@/utils/translate";

export interface Viewport3DViewProps {
  values?: Viewport3DValues;
  /** 所属 X6 节点；设计态拖动模型后用于回写模型坐标 */
  node?: Node;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const BETA_LIMITS = VIEWPORT3D_VIEW_LIMITS.beta;
const RADIUS_LIMITS = VIEWPORT3D_VIEW_LIMITS.radius;

const roundViewValue = (value: number) => Math.round(value * 10000) / 10000;

function toModelSettings(item: Viewport3DModelItem): Canvas3DModelSettings {
  return {
    url: "",
    preset: "chiller",
    autoRotate: false,
    rotateSpeed: 0.45,
    scale: 1,
    playAnimation: true,
    power: item.power,
    alarm: item.alarm,
    fault: item.fault,
  };
}

/** 模型内容重建依据：类型与自定义地址；位置/旋转/缩放仅更新节点变换 */
function contentKeyOf(item: Viewport3DModelItem) {
  return item.type === "custom" ? `custom:${item.url.trim()}` : "chiller";
}

/** 自定义模型的提示文案名称 */
function modelNoticeName(item: Viewport3DModelItem) {
  return item.name || translate("viewport3d.model.unnamedDefault");
}

/** 视口内的地面网格，使用自发光贴图避免受灯光影响，仅模型图层可见。 */
function buildGrid(scene: Scene): AbstractMesh {
  const ground = CreateGround(
    "viewport3d-ground",
    { width: 140, height: 140, subdivisions: 1 },
    scene
  );
  ground.position.y = 0;
  ground.layerMask = MODEL_LAYER_MASK;
  ground.isPickable = false;

  const material = new StandardMaterial("viewport3d-ground-mat", scene);
  material.specularColor = Color3.Black();
  material.diffuseColor = Color3.White();
  material.emissiveColor = new Color3(0.04, 0.07, 0.14);

  const texture = new DynamicTexture(
    "viewport3d-grid",
    { width: 512, height: 512 },
    scene,
    true
  );
  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = "#050a13";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "rgba(64, 132, 255, 0.2)";
  ctx.lineWidth = 1;
  for (let index = 0; index <= 32; index += 1) {
    const point = index * 16 + 0.5;
    ctx.beginPath();
    ctx.moveTo(point, 0);
    ctx.lineTo(point, 512);
    ctx.moveTo(0, point);
    ctx.lineTo(512, point);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(96, 172, 255, 0.5)";
  ctx.lineWidth = 2;
  for (let index = 0; index <= 4; index += 1) {
    const point = index * 128 + 0.5;
    ctx.beginPath();
    ctx.moveTo(point, 0);
    ctx.lineTo(point, 512);
    ctx.moveTo(0, point);
    ctx.lineTo(512, point);
    ctx.stroke();
  }
  texture.update();
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.wrapV = Texture.WRAP_ADDRESSMODE;
  texture.uScale = 4;
  texture.vScale = 4;
  material.diffuseTexture = texture;
  ground.material = material;
  return ground;
}

interface ModelEntry {
  item: Viewport3DModelItem;
  contentKey: string;
  placement: TransformNode;
  runtime: ChillerModelRuntime | null;
  meshes: Set<AbstractMesh>;
  token: number;
  disposed: boolean;
  /** 自定义模型加载状态，用于聚合加载进度；冷水机组恒为 ready */
  status: "ready" | "waiting" | "loading" | "error" | "empty";
  /** 单个模型加载进度 0–1 */
  progress: number;
}

interface Viewport3DNotice {
  tone: "info" | "error";
  text: string;
}

interface Viewport3DLoadingProgress {
  /** 需要加载的自定义模型总数 */
  total: number;
  /** 已结束加载（成功/失败/未填地址）的模型数 */
  done: number;
  /** 总体加载百分比 0–100 */
  percent: number;
}

/**
 * 独立 3D 视口组件。
 *
 * 只占据 X6 页面中的一个节点区域：内部自建 Babylon Engine/Scene/透视相机，
 * 支持旋转、平移、缩放视角、多个内置模型与自定义地址模型（GLB / GLTF）；
 * 页面其它 2D 组件不受影响。
 * 设计态：拖动视口空白区域移动视口节点，点击模型选中（右侧属性面板编辑该模型），
 * 左键拖动模型沿地面移动模型位置，Alt + 拖动旋转视角、Alt + 滚轮缩放；
 * 预览/运行态直接左键旋转。
 */
export function Viewport3DView({ values, node }: Viewport3DViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRef = useRef(node);
  nodeRef.current = node;
  const settings = normalizeViewport3DValues(values);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [runtime] = useState(() => isRuntimeMode());
  const [error, setError] = useState<string | undefined>(undefined);
  const [dropActive, setDropActive] = useState(false);
  const [modelDragging, setModelDragging] = useState(false);
  const [notice, setNotice] = useState<Viewport3DNotice | null>(null);
  const [loadingProgress, setLoadingProgress] =
    useState<Viewport3DLoadingProgress | null>(null);
  const resetRef = useRef<() => void>(() => {});

  // 从组件库拖拽 3D 模型经过视口时高亮提示，松开后由拖放校验写入模型列表
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let active = false;
    const update = (event: PointerEvent) => {
      const dnd = document.querySelector<HTMLElement>(
        ".x6-widget-dnd.dragging"
      );
      let next = false;
      if (dnd) {
        const shape = dnd
          .querySelector<HTMLElement>(".x6-node[data-shape]")
          ?.getAttribute("data-shape");
        if (resolveViewport3DDropModelType(shape)) {
          const rect = root.getBoundingClientRect();
          next =
            event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom;
        }
      }
      if (next !== active) {
        active = next;
        setDropActive(next);
      }
    };
    const reset = () => {
      if (!active) return;
      active = false;
      setDropActive(false);
    };
    window.addEventListener("pointermove", update, true);
    window.addEventListener("pointerup", reset, true);
    window.addEventListener("pointercancel", reset, true);
    return () => {
      window.removeEventListener("pointermove", update, true);
      window.removeEventListener("pointerup", reset, true);
      window.removeEventListener("pointercancel", reset, true);
    };
  }, []);

  useEffect(() => {
    const container = rootRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let engine: Engine;
    try {
      engine = new Engine(
        canvas,
        true,
        {
          preserveDrawingBuffer: true,
          stencil: false,
          antialias: true,
          powerPreference: "high-performance",
          failIfMajorPerformanceCaveat: false,
        },
        false
      );
    } catch (err) {
      console.warn(translate("viewport3d.webglUnavailable"), err);
      setError(translate("viewport3d.webglUnavailable"));
      return undefined;
    }
    engine.setHardwareScalingLevel(
      1 / Math.min(Math.max(window.devicePixelRatio || 1, 1), 2)
    );

    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.016, 0.032, 0.07, 1);
    scene.environmentIntensity = 0.55;
    // 不拦截指针默认行为：设计态画布内需要把 mousedown 冒泡给 X6，
    // 否则 Babylon 会取消 pointerdown 的默认行为，导致 X6 收不到 mousedown、节点无法拖动。
    scene.preventDefaultOnPointerDown = false;
    scene.preventDefaultOnPointerUp = false;

    // 视角：优先使用节点数据里记忆的视角（设计态调整后保存，预览态沿用）
    const savedView = normalizeViewport3DView(settingsRef.current.view);
    const camera = new ArcRotateCamera(
      "viewport3d-camera",
      savedView.alpha,
      savedView.beta,
      savedView.radius,
      new Vector3(savedView.targetX, savedView.targetY, savedView.targetZ),
      scene
    );
    camera.layerMask = MODEL_LAYER_MASK;
    camera.minZ = 0.1;
    camera.maxZ = 300;
    camera.fov = 0.8;

    const hemi = new HemisphericLight(
      "viewport3d-hemi",
      new Vector3(0.2, 1, 0.3),
      scene
    );
    hemi.intensity = 0.45;
    hemi.diffuse = new Color3(0.75, 0.84, 1);
    hemi.groundColor = new Color3(0.08, 0.12, 0.2);

    const headLight = new DirectionalLight(
      "viewport3d-head",
      new Vector3(0.3, -0.6, 0.7),
      scene
    );
    headLight.intensity = 0.78;
    headLight.diffuse = new Color3(1, 0.98, 0.95);

    try {
      scene.environmentTexture = createEnvironmentTexture(scene);
    } catch (envError) {
      console.warn(translate("canvas3d.reflectionFailed"), envError);
    }

    const ground = buildGrid(scene);
    const modelsRoot = new TransformNode("viewport3d-models", scene);
    let entries: ModelEntry[] = [];
    let lastModels: Viewport3DModelItem[] | null = null;

    // 选中高亮环：设计态标识当前选中的模型
    const selectionRing = CreateTorus(
      "viewport3d-selection-ring",
      { diameter: 5.2, thickness: 0.08, tessellation: 64 },
      scene
    );
    selectionRing.layerMask = MODEL_LAYER_MASK;
    selectionRing.isPickable = false;
    const selectionMaterial = new StandardMaterial(
      "viewport3d-selection-mat",
      scene
    );
    selectionMaterial.disableLighting = true;
    selectionMaterial.emissiveColor = new Color3(0.36, 0.68, 1);
    selectionMaterial.alpha = 0.95;
    selectionRing.material = selectionMaterial;
    selectionRing.setEnabled(false);

    /** 设计态拖动模型时的临时位置（提交到节点数据前优先使用） */
    let draggedModel: { id: string; x: number; z: number } | null = null;

    // 模型选中状态（与右侧属性面板编辑器共享）
    const selectionNodeId = nodeRef.current?.id;
    let selectedModelId: string | null = selectionNodeId
      ? getSelectedViewport3DModel(selectionNodeId)
      : null;
    const unsubscribeSelection = selectionNodeId
      ? subscribeViewport3DModelSelection(selectionNodeId, () => {
          selectedModelId = getSelectedViewport3DModel(selectionNodeId);
        })
      : () => {};

    // 自定义模型加载/错误提示
    const notices = new Map<string, Viewport3DNotice>();
    const syncNotice = () => {
      const list = Array.from(notices.values());
      const next = list.find((item) => item.tone === "error") ?? list[0] ?? null;
      setNotice((prev) => {
        if (!prev && !next) return prev;
        if (prev && next && prev.tone === next.tone && prev.text === next.text) {
          return prev;
        }
        return next;
      });
    };

    // 聚合自定义模型加载进度：模型较大或数量较多时显示进度条
    let progressKey = "";
    const syncProgress = () => {
      const customs = entries.filter((entry) => entry.item.type === "custom");
      const total = customs.length;
      let next: Viewport3DLoadingProgress | null = null;
      if (total > 0) {
        let finished = 0;
        let sum = 0;
        customs.forEach((entry) => {
          if (
            entry.status === "ready" ||
            entry.status === "error" ||
            entry.status === "empty"
          ) {
            finished += 1;
            sum += 1;
          } else if (entry.status === "loading") {
            sum += clamp(entry.progress, 0, 1);
          }
        });
        if (finished < total) {
          const percent = Math.min(99, Math.round((sum / total) * 100));
          next = { total, done: finished, percent };
        }
      }
      const key = next ? `${next.total}|${next.done}|${next.percent}` : "";
      if (key === progressKey) return;
      progressKey = key;
      setLoadingProgress(next);
    };

    const applyPlacement = (
      placement: TransformNode,
      item: Viewport3DModelItem,
      override?: { x: number; z: number } | null
    ) => {
      placement.position.set(
        override ? override.x : item.x,
        item.y,
        override ? override.z : item.z
      );
      placement.rotation.y = (item.rotationY * Math.PI) / 180;
      placement.scaling.setAll(item.scale);
    };

    const disposeEntry = (entry: ModelEntry) => {
      entry.disposed = true;
      entry.token += 1;
      entry.runtime?.dispose();
      entry.placement.dispose(false, true);
      if (notices.delete(entry.item.id)) syncNotice();
    };

    /** 计算网格在指定根节点局部坐标系中的包围盒 */
    const measureLocalBounds = (
      root: TransformNode,
      meshes: AbstractMesh[]
    ) => {
      root.computeWorldMatrix(true);
      const inverse = Matrix.Invert(root.getWorldMatrix());
      let min: Vector3 | null = null;
      let max: Vector3 | null = null;
      meshes.forEach((mesh) => {
        if (!mesh.isVisible || mesh.getTotalVertices() <= 0) return;
        mesh.computeWorldMatrix(true);
        const box = mesh.getBoundingInfo().boundingBox;
        const low = box.minimumWorld;
        const high = box.maximumWorld;
        for (let ix = 0; ix < 2; ix += 1) {
          for (let iy = 0; iy < 2; iy += 1) {
            for (let iz = 0; iz < 2; iz += 1) {
              const point = Vector3.TransformCoordinates(
                new Vector3(
                  ix ? high.x : low.x,
                  iy ? high.y : low.y,
                  iz ? high.z : low.z
                ),
                inverse
              );
              min = min ? Vector3.Minimize(min, point) : point.clone();
              max = max ? Vector3.Maximize(max, point) : point.clone();
            }
          }
        }
      });
      if (!min || !max) return null;
      return { min, max };
    };

    const loadCustomModel = async (entry: ModelEntry, rawUrl: string) => {
      const url = rawUrl.trim();
      const token = (entry.token += 1);
      if (!url) {
        entry.status = "empty";
        entry.progress = 0;
        notices.set(entry.item.id, {
          tone: "info",
          text: translate("viewport3d.model.needUrl"),
        });
        syncNotice();
        syncProgress();
        return;
      }

      entry.status = "loading";
      entry.progress = 0;
      notices.delete(entry.item.id);
      syncNotice();
      syncProgress();

      try {
        const result = await ImportMeshAsync(url, scene, {
          onProgress: (event) => {
            if (entry.disposed || entry.token !== token) return;
            const progress =
              event.lengthComputable && event.total > 0
                ? Math.min(1, event.loaded / event.total)
                : 0;
            entry.progress = progress;
            syncProgress();
          },
        });
        if (entry.disposed || entry.token !== token) {
          result.meshes.forEach((mesh) => mesh.dispose(false, true));
          result.transformNodes.forEach((node) => node.dispose());
          return;
        }

        const contentRoot = new TransformNode(
          `viewport3d-custom-${entry.item.id}`,
          scene
        );
        contentRoot.parent = entry.placement;
        const roots = new Set<TransformNode>();
        const collectRoot = (node: AbstractMesh | TransformNode) => {
          let current: TransformNode | null = node as TransformNode;
          while (current.parent) current = current.parent as TransformNode;
          if (current && current !== contentRoot) roots.add(current);
        };
        result.meshes.forEach(collectRoot);
        result.transformNodes.forEach(collectRoot);
        roots.forEach((root) => root.setParent(contentRoot));

        const meshes = contentRoot.getChildMeshes(false);
        const bounds = measureLocalBounds(contentRoot, meshes);
        if (bounds) {
          const center = bounds.min.add(bounds.max).scale(0.5);
          const size = bounds.max.subtract(bounds.min);
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          // 统一归一化到约 4.2 个场景单位，保证不同来源模型大小接近
          const fit = 4.2 / maxDim;
          contentRoot.scaling.setAll(fit);
          contentRoot.position.set(
            -center.x * fit,
            -center.y * fit,
            -center.z * fit
          );
        }
        meshes.forEach((mesh) => {
          mesh.layerMask = MODEL_LAYER_MASK;
          mesh.isPickable = true;
          entry.meshes.add(mesh);
        });
        entry.status = "ready";
        entry.progress = 1;
        notices.delete(entry.item.id);
        syncNotice();
        syncProgress();
      } catch (error) {
        if (entry.disposed || entry.token !== token) return;
        console.warn("viewport3d custom model load failed", error);
        entry.status = "error";
        entry.progress = 0;
        notices.set(entry.item.id, {
          tone: "error",
          text: translate("viewport3d.model.loadFailed", {
            name: modelNoticeName(entry.item),
          }),
        });
        syncNotice();
        syncProgress();
      }
    };

    const createEntry = (item: Viewport3DModelItem): ModelEntry => {
      const placement = new TransformNode(
        `viewport3d-model-${item.id}`,
        scene
      );
      placement.parent = modelsRoot;
      const isCustom = item.type === "custom";
      const entry: ModelEntry = {
        item,
        contentKey: contentKeyOf(item),
        placement,
        runtime: null,
        meshes: new Set<AbstractMesh>(),
        token: 0,
        disposed: false,
        status: isCustom
          ? item.url.trim()
            ? "waiting"
            : "empty"
          : "ready",
        progress: 0,
      };
      if (isCustom) {
        void loadCustomModel(entry, item.url);
      } else {
        const runtimeModel = buildChillerModel(scene, placement, {
          applyView: false,
        });
        entry.runtime = runtimeModel;
        placement
          .getChildMeshes(false)
          .forEach((mesh) => entry.meshes.add(mesh));
      }
      applyPlacement(placement, item, null);
      return entry;
    };

    const reconcileModels = (models: Viewport3DModelItem[]) => {
      // 位置提交到节点数据后，松开临时覆盖，回到以数据为准
      if (draggedModel) {
        const committed = models.find((model) => model.id === draggedModel?.id);
        if (
          committed &&
          Math.abs(committed.x - draggedModel.x) < 0.005 &&
          Math.abs(committed.z - draggedModel.z) < 0.005
        ) {
          draggedModel = null;
        }
      }

      const existingById = new Map(entries.map((entry) => [entry.item.id, entry]));
      const stale: ModelEntry[] = [];
      const nextEntries: ModelEntry[] = [];
      models.forEach((item) => {
        const existing = existingById.get(item.id);
        if (existing && existing.contentKey === contentKeyOf(item)) {
          existingById.delete(item.id);
          existing.item = item;
          nextEntries.push(existing);
          return;
        }
        if (existing) {
          existingById.delete(item.id);
          stale.push(existing);
        }
        nextEntries.push(createEntry(item));
      });
      existingById.forEach((entry) => stale.push(entry));
      stale.forEach(disposeEntry);
      entries = nextEntries;

      entries.forEach((entry) => {
        applyPlacement(
          entry.placement,
          entry.item,
          draggedModel && draggedModel.id === entry.item.id
            ? draggedModel
            : null
        );
      });
      syncProgress();
    };

    const groundPointAt = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const ray = scene.createPickingRay(
        clientX - rect.left,
        clientY - rect.top,
        Matrix.Identity(),
        camera
      );
      if (Math.abs(ray.direction.y) < 1e-5) return null;
      const distance = -ray.origin.y / ray.direction.y;
      if (distance < 0) return null;
      return {
        x: ray.origin.x + ray.direction.x * distance,
        z: ray.origin.z + ray.direction.z * distance,
      };
    };

    const pickModelAt = (clientX: number, clientY: number): ModelEntry | null => {
      const rect = canvas.getBoundingClientRect();
      const info = scene.pick(
        clientX - rect.left,
        clientY - rect.top,
        (mesh) =>
          mesh !== ground &&
          mesh.layerMask === MODEL_LAYER_MASK &&
          mesh.isEnabled() &&
          mesh.isVisible
      );
      const picked = info?.pickedMesh as AbstractMesh | null | undefined;
      if (!picked) return null;
      return entries.find((entry) => entry.meshes.has(picked)) ?? null;
    };

    const commitModelPosition = (id: string, x: number, z: number) => {
      const target = nodeRef.current;
      if (!target) return false;
      const data = (target.getData() ?? {}) as LooseObject;
      const models = updateViewport3DModelItem(
        settingsRef.current.models,
        id,
        { x, z }
      );
      target.setData(
        { values: { ...(data.values ?? {}), models } },
        { deep: false }
      );
      return true;
    };

    /** 把当前相机视角写回节点数据：设计态调整后预览页沿用该视角 */
    let persistViewTimer = 0;
    const persistCameraView = () => {
      if (isRuntimeMode()) return;
      const target = nodeRef.current;
      if (!target) return;
      const view: Viewport3DViewState = {
        alpha: roundViewValue(camera.alpha),
        beta: roundViewValue(camera.beta),
        radius: roundViewValue(camera.radius),
        targetX: roundViewValue(camera.target.x),
        targetY: roundViewValue(camera.target.y),
        targetZ: roundViewValue(camera.target.z),
      };
      const data = (target.getData() ?? {}) as LooseObject;
      target.setData(
        { values: { ...(data.values ?? {}), view } },
        { deep: false }
      );
    };
    const schedulePersistCameraView = () => {
      if (isRuntimeMode()) return;
      window.clearTimeout(persistViewTimer);
      persistViewTimer = window.setTimeout(() => {
        persistViewTimer = 0;
        persistCameraView();
      }, 260);
    };

    const resetView = () => {
      // 设计态重置为默认视角并记忆；运行态回到预览时记忆的视角
      const view = isRuntimeMode() ? savedView : VIEWPORT3D_DEFAULT_VIEW;
      camera.alpha = view.alpha;
      camera.beta = view.beta;
      camera.radius = view.radius;
      camera.target.set(view.targetX, view.targetY, view.targetZ);
      if (!isRuntimeMode()) persistCameraView();
    };
    resetRef.current = resetView;

    interface DragState {
      mode: "orbit" | "pan";
      x: number;
      y: number;
      alpha: number;
      beta: number;
      target: Vector3;
    }
    let drag: DragState | null = null;
    let modelDrag: { id: string; offsetX: number; offsetZ: number } | null =
      null;

    const onPointerDown = (event: PointerEvent) => {
      const isLeft = event.button === 0;
      const isMiddle = event.button === 1;
      const isRight = event.button === 2;
      if (!(isLeft || isMiddle || isRight)) return;

      // 设计态普通左键：命中模型时拖动模型（沿地面平面移动）；
      // 未命中模型时不拦截事件，冒泡给 X6 用于拖动/选中视口节点本身。
      if (!isRuntimeMode() && isLeft && !event.altKey) {
        const entry = pickModelAt(event.clientX, event.clientY);
        if (entry) {
          const point = groundPointAt(event.clientX, event.clientY);
          event.preventDefault();
          event.stopPropagation();
          if (selectionNodeId) {
            setSelectedViewport3DModel(selectionNodeId, entry.item.id);
          }
          modelDrag = {
            id: entry.item.id,
            offsetX: point ? entry.item.x - point.x : 0,
            offsetZ: point ? entry.item.z - point.z : 0,
          };
          draggedModel = {
            id: entry.item.id,
            x: entry.item.x,
            z: entry.item.z,
          };
          setModelDragging(true);
          const graph = nodeRef.current?.model?.graph;
          if (graph && nodeRef.current) {
            if (!graph.getSelectedCells().includes(nodeRef.current)) {
              graph.resetSelection(nodeRef.current);
            }
            // 鼠标事件已被拖动逻辑拦截，主动通知配置面板切回该视口的属性
            graph.trigger(GraphCellEvent.onShowConfig, {
              cell: nodeRef.current,
            });
          }
        } else if (selectionNodeId && selectedModelId !== null) {
          // 点击视口空白处取消模型选中，同时保留事件冒泡用于拖动/选中视口节点
          setSelectedViewport3DModel(selectionNodeId, null);
        }
        return;
      }

      const canOrbit = isRuntimeMode() || event.altKey;
      if (!canOrbit) return;
      event.preventDefault();
      event.stopPropagation();
      drag = {
        mode: isLeft ? "orbit" : "pan",
        x: event.clientX,
        y: event.clientY,
        alpha: camera.alpha,
        beta: camera.beta,
        target: camera.target.clone(),
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (modelDrag) {
        event.preventDefault();
        const point = groundPointAt(event.clientX, event.clientY);
        if (!point) return;
        const x = clamp(point.x + modelDrag.offsetX, -40, 40);
        const z = clamp(point.z + modelDrag.offsetZ, -40, 40);
        draggedModel = { id: modelDrag.id, x, z };
        const entry = entries.find((item) => item.item.id === modelDrag?.id);
        if (entry) {
          entry.placement.position.x = x;
          entry.placement.position.z = z;
        }
        return;
      }
      if (!drag) return;
      event.preventDefault();
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (drag.mode === "orbit") {
        camera.alpha = drag.alpha - dx * 0.008;
        camera.beta = clamp(
          drag.beta - dy * 0.006,
          BETA_LIMITS[0],
          BETA_LIMITS[1]
        );
        return;
      }
      const scale = camera.radius * 0.0016;
      const right = camera.getDirection(Vector3.Right());
      const up = camera.getDirection(Vector3.Up());
      camera.target.copyFrom(drag.target);
      camera.target.subtractInPlace(right.scale(dx * scale));
      camera.target.addInPlace(up.scale(dy * scale));
    };

    const finishDrag = () => {
      if (modelDrag) {
        const current = draggedModel;
        if (current) {
          const x = Math.round(current.x * 100) / 100;
          const z = Math.round(current.z * 100) / 100;
          const committed = commitModelPosition(current.id, x, z);
          draggedModel = committed ? { id: current.id, x, z } : null;
        }
        modelDrag = null;
        setModelDragging(false);
      }
      if (drag) {
        drag = null;
        persistCameraView();
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (!(isRuntimeMode() || event.altKey)) return;
      event.preventDefault();
      event.stopPropagation();
      camera.radius = clamp(
        camera.radius * Math.exp(event.deltaY * 0.001),
        RADIUS_LIMITS[0],
        RADIUS_LIMITS[1]
      );
      schedulePersistCameraView();
    };

    const onContextMenu = (event: MouseEvent) => {
      if (isRuntimeMode()) event.preventDefault();
    };

    const onDoubleClick = () => {
      if (isRuntimeMode()) resetView();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", onContextMenu);
    canvas.addEventListener("dblclick", onDoubleClick);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);

    const handleVisibility = () => {
      if (document.hidden) engine.stopRenderLoop(render);
      else engine.runRenderLoop(render);
    };
    document.addEventListener("visibilitychange", handleVisibility);

    let disposed = false;
    let lastNow = performance.now();
    function render() {
      if (disposed) return;
      const current = settingsRef.current;
      if (current.models !== lastModels) {
        lastModels = current.models;
        reconcileModels(current.models);
      }
      ground.setEnabled(current.showGrid);
      const now = performance.now();
      const dt = Math.min(now - lastNow, 100);
      lastNow = now;

      if (current.autoRotate && !drag && !modelDrag) {
        camera.alpha += dt * 0.00035;
      }
      // 主光跟随相机方向，任意视角下模型正面都有照明
      headLight.direction.copyFrom(
        camera.target.subtract(camera.position).normalize()
      );
      entries.forEach((entry) => {
        entry.runtime?.update(toModelSettings(entry.item), now, dt);
      });
      // 选中高亮环：仅设计态显示当前选中的模型
      const selectedEntry =
        !isRuntimeMode() && selectedModelId
          ? entries.find((entry) => entry.item.id === selectedModelId)
          : undefined;
      if (selectedEntry) {
        const ringScale = Math.max(0.2, selectedEntry.item.scale);
        selectionRing.setEnabled(true);
        selectionRing.position.set(
          selectedEntry.placement.position.x,
          0.06,
          selectedEntry.placement.position.z
        );
        selectionRing.scaling.set(ringScale, 1, ringScale);
      } else {
        selectionRing.setEnabled(false);
      }
      scene.render();
    }

    engine.runRenderLoop(render);
    const raf = requestAnimationFrame(() => engine.resize());
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => engine.resize());
      observer.observe(container);
    }
    const onWindowResize = () => engine.resize();
    window.addEventListener("resize", onWindowResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(persistViewTimer);
      observer?.disconnect();
      window.removeEventListener("resize", onWindowResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("contextmenu", onContextMenu);
      canvas.removeEventListener("dblclick", onDoubleClick);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
      engine.stopRenderLoop(render);
      unsubscribeSelection();
      notices.clear();
      entries.forEach(disposeEntry);
      entries = [];
      try {
        scene.dispose();
      } catch {
        // ignore
      }
      try {
        engine.dispose();
      } catch {
        // ignore
      }
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-viewport3d=""
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        borderRadius: 10,
        border: dropActive
          ? "1px dashed rgba(140, 200, 255, 0.95)"
          : "1px solid rgba(110, 160, 255, 0.28)",
        boxShadow: dropActive
          ? "inset 0 0 0 1px rgba(90, 160, 255, 0.55), 0 0 18px rgba(80, 150, 255, 0.35)"
          : "none",
        background:
          "radial-gradient(ellipse 120% 90% at 50% 38%, #12264a 0%, #0a1730 42%, #050b18 75%, #030711 100%)",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          outline: "none",
          touchAction: "none",
          cursor: runtime ? "grab" : modelDragging ? "grabbing" : "default",
        }}
      />
      {(notice || loadingProgress) && (
        <div
          style={{
            position: "absolute",
            left: 8,
            top: 8,
            maxWidth: "72%",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 6,
            pointerEvents: "none",
          }}
        >
          {notice && (
            <div
              style={{
                padding: "2px 8px",
                borderRadius: 4,
                fontSize: 11,
                lineHeight: 1.5,
                color: notice.tone === "error" ? "#ffb37a" : "#9fb8de",
                background: "rgba(5, 11, 23, 0.72)",
              }}
            >
              {notice.text}
            </div>
          )}
          {loadingProgress && (
            <div
              style={{
                minWidth: 190,
                maxWidth: "100%",
                padding: "6px 10px",
                borderRadius: 6,
                border: "1px solid rgba(96, 156, 255, 0.32)",
                background: "rgba(5, 11, 23, 0.82)",
                color: "#dbe9ff",
                fontSize: 11,
                lineHeight: 1.5,
              }}
            >
              <div>
                {translate("viewport3d.progress.loading", {
                  done: loadingProgress.done,
                  total: loadingProgress.total,
                  percent: loadingProgress.percent,
                })}
              </div>
              <div
                style={{
                  marginTop: 5,
                  height: 4,
                  borderRadius: 2,
                  background: "rgba(116, 156, 222, 0.24)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${loadingProgress.percent}%`,
                    height: "100%",
                    borderRadius: 2,
                    background: "linear-gradient(90deg, #3f7fff, #71d2ff)",
                    transition: "width 0.2s ease",
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
      {dropActive && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 10,
            background: "rgba(24, 68, 150, 0.22)",
            color: "#e2efff",
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: 0.5,
            pointerEvents: "none",
          }}
        >
          {translate("viewport3d.dropHint")}
        </div>
      )}
      {!runtime && !error && (
        <div
          style={{
            position: "absolute",
            left: 8,
            bottom: 8,
            padding: "2px 8px",
            borderRadius: 4,
            fontSize: 11,
            lineHeight: 1.5,
            color: "#9fb8de",
            background: "rgba(5, 11, 23, 0.72)",
            pointerEvents: "none",
          }}
        >
          {translate("viewport3d.designHint")}
        </div>
      )}
      {error ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 12,
            color: "#ffb37a",
            fontSize: 12,
            textAlign: "center",
          }}
        >
          {error}
        </div>
      ) : (
        <button
          type="button"
          title={translate("canvas3d.resetView")}
          onClick={() => resetRef.current()}
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            height: 24,
            padding: "0 8px",
            borderRadius: 4,
            border: "1px solid rgba(120, 170, 255, 0.4)",
            background: "rgba(5, 11, 23, 0.72)",
            color: "#cfe1ff",
            fontSize: 11,
            cursor: "pointer",
          }}
        >
          {translate("canvas3d.resetView")}
        </button>
      )}
    </div>
  );
}

export default Viewport3DView;
