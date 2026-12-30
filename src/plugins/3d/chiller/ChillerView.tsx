import { useEffect, useRef, useState } from "react";
import type { Node } from "@antv/x6";
import type { Canvas3DModelPlacement } from "/@/components/canvas3d/modelTypes";
import {
  normalizeChillerViewPitch,
  normalizeChillerViewYaw,
} from "/@/components/canvas3d/chillerModel";
import { getCanvas3DEnvironment } from "/@/components/canvas3d/Canvas3DEnvironment";
import {
  readChillerSettings,
  type ChillerValues,
  type ChillerStatus,
} from "./settings";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import { translate } from "/@/utils/translate";

/**
 * 累加元素相对 root 的布局偏移（与 CSS 3D 变换无关）。
 * 每走一层 offsetParent，要减去该父级的滚动偏移（X6 分页会居中并滚动容器）。
 */
function layoutOffsetWithin(element: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let current: HTMLElement | null = element;
  let guard = 0;
  while (current && current !== root && guard < 64) {
    guard += 1;
    x += current.offsetLeft;
    y += current.offsetTop;
    const parent = current.offsetParent as HTMLElement | null;
    if (!parent) break;
    x -= parent.scrollLeft;
    y -= parent.scrollTop;
    current = parent;
  }
  return { x, y };
}

/** 根据 X6 节点在模型图层画布中的位置/尺寸计算模型摆放区域。 */
function getPlacement(
  node: Node | undefined,
  stage: HTMLElement | null
): Canvas3DModelPlacement | null {
  if (!node) return null;
  const graph = node.model?.graph;
  if (!graph) return null;
  const size = node.size();
  const position = node.position();
  const scale = graph.scale();
  // X6 local 坐标以 graph.container 左上角为原点，而模型图层画布与舞台对齐；
  // 需要补上容器（分页居中、滚动、平移）相对模型图层画布的布局偏移。
  const topLeft = graph.graphToLocal(position.x, position.y);
  const width = size.width * scale.sx;
  const height = size.height * scale.sy;

  let offsetX = 0;
  let offsetY = 0;
  const container = graph.container;
  if (stage && container && stage.contains(container)) {
    const overlay = stage.querySelector<HTMLCanvasElement>(
      "[data-canvas3d-model-canvas]"
    );
    if (overlay && stage.contains(overlay)) {
      const base = layoutOffsetWithin(container, stage);
      const canvasOrigin = layoutOffsetWithin(overlay, stage);
      offsetX = base.x - canvasOrigin.x;
      offsetY = base.y - canvasOrigin.y;
    }
  }

  return {
    x: topLeft.x + offsetX + width / 2,
    y: topLeft.y + offsetY + height / 2,
    width,
    height,
  };
}

export interface ChillerViewProps {
  values?: ChillerValues;
  node?: Node;
}

/**
 * 画布内的冷水机组 3D 模型组件。
 *
 * 组件本身不创建 Engine/Scene/Canvas，只向外层 Canvas3DStage 注册模型描述；
 * 真正渲染由外层 3D 环境统一完成，因此可以同时挂载多个 3D 模型。
 * 设计态 Alt + 拖动可调整模型视角，松开后写入节点数据（预览态沿用记忆的视角）。
 */
export function ChillerView({ values, node }: ChillerViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const settings = readChillerSettings(values);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [runtime] = useState(() => isRuntimeMode());
  const [error, setError] = useState<string | undefined>(undefined);
  // 设计态拖动调整视角时的临时覆盖值，节点数据回传后再交回 settings
  const viewOverrideRef = useRef<{ yaw: number; pitch: number } | null>(null);
  const overrideTimerRef = useRef(0);

  // 节点数据中的视角更新后清除临时覆盖，避免覆盖住属性面板的修改
  useEffect(() => {
    const override = viewOverrideRef.current;
    if (!override) return;
    if (
      Math.abs(settings.viewYaw - override.yaw) < 0.01 &&
      Math.abs(settings.viewPitch - override.pitch) < 0.01
    ) {
      viewOverrideRef.current = null;
      if (overrideTimerRef.current) {
        window.clearTimeout(overrideTimerRef.current);
        overrideTimerRef.current = 0;
      }
    }
  }, [settings.viewYaw, settings.viewPitch]);

  // 设计态 Alt + 拖动调整视角并记忆；预览/运行态保持节点数据里的视角
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !node || runtime) return undefined;
    let drag: { x: number; y: number; yaw: number; pitch: number } | null =
      null;

    const removeListeners = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onFinish, true);
      window.removeEventListener("pointercancel", onFinish, true);
    };

    const onMove = (event: PointerEvent) => {
      if (!drag) return;
      event.preventDefault();
      const yaw = normalizeChillerViewYaw(
        drag.yaw + (event.clientX - drag.x) * 0.45
      );
      const pitch = normalizeChillerViewPitch(
        drag.pitch - (event.clientY - drag.y) * 0.35
      );
      viewOverrideRef.current = { yaw, pitch };
    };

    const onFinish = (event: PointerEvent) => {
      if (!drag) return;
      event.preventDefault();
      drag = null;
      removeListeners();
      const next = viewOverrideRef.current;
      if (!next) return;
      const data = (node.getData() ?? {}) as LooseObject;
      node.setData(
        {
          values: {
            ...(data.values ?? {}),
            viewYaw: next.yaw,
            viewPitch: next.pitch,
          },
        },
        { deep: false }
      );
      if (overrideTimerRef.current) {
        window.clearTimeout(overrideTimerRef.current);
      }
      // 兜底：节点数据回传异常时也释放临时覆盖
      overrideTimerRef.current = window.setTimeout(() => {
        overrideTimerRef.current = 0;
        viewOverrideRef.current = null;
      }, 800);
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || !event.altKey || drag) return;
      event.preventDefault();
      event.stopPropagation();
      const current = viewOverrideRef.current ?? {
        yaw: settingsRef.current.viewYaw,
        pitch: settingsRef.current.viewPitch,
      };
      drag = {
        x: event.clientX,
        y: event.clientY,
        yaw: current.yaw,
        pitch: current.pitch,
      };
      if (overrideTimerRef.current) {
        window.clearTimeout(overrideTimerRef.current);
        overrideTimerRef.current = 0;
      }
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onFinish, true);
      window.addEventListener("pointercancel", onFinish, true);
    };

    root.addEventListener("pointerdown", onDown);
    return () => {
      root.removeEventListener("pointerdown", onDown);
      removeListeners();
      if (overrideTimerRef.current) {
        window.clearTimeout(overrideTimerRef.current);
        overrideTimerRef.current = 0;
      }
    };
  }, [node, runtime]);

  useEffect(() => {
    if (!node) return undefined;
    let cancelled = false;
    let unregister: (() => void) | undefined;
    let raf = 0;
    let attempts = 0;

    const register = () => {
      if (cancelled) return;
      const stage = rootRef.current?.closest<HTMLElement>(
        "[data-canvas3d-env]"
      );
      const controller = getCanvas3DEnvironment(
        stage?.dataset.canvas3dEnv
      );
      if (!controller) {
        attempts += 1;
        if (attempts > 180) {
          setError(translate("chiller.noEnvironment"));
          return;
        }
        raf = requestAnimationFrame(register);
        return;
      }
      unregister = controller.registerModel({
        id: node.id,
        getSettings: () => {
          const base = settingsRef.current;
          const override = viewOverrideRef.current;
          return override
            ? { ...base, viewYaw: override.yaw, viewPitch: override.pitch }
            : base;
        },
        getPlacement: () => getPlacement(node, stage),
        onStatus: (next: ChillerStatus) => {
          if (!cancelled) setError(next.error);
        },
      });
    };

    register();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      unregister?.();
    };
  }, [node]);

  return (
    <div
      ref={rootRef}
      title={runtime ? undefined : translate("chiller.viewHint")}
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: "transparent",
        overflow: "hidden",
      }}
    >
      {error && (
        <span
          style={{
            position: "absolute",
            left: 8,
            right: 8,
            bottom: 6,
            fontSize: 11,
            lineHeight: 1.4,
            color: "#ffb37a",
            wordBreak: "break-word",
          }}
        >
          {error}
        </span>
      )}
    </div>
  );
}

export default ChillerView;
