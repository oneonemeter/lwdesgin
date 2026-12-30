import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Segmented } from "antd";
import styles from "./Canvas3DStage.module.less";
import {
  Canvas3DEnvironmentController,
  registerCanvas3DEnvironment,
} from "./Canvas3DEnvironment";
import { translate } from "/@/utils/translate";


export type CanvasViewMode = "2d" | "3d";

export interface Canvas3DView {
  /** 绕 X 轴俯视角（deg），数值越大越接近从正上方俯视 */
  tilt: number;
  /** 绕 Y 轴水平旋转角（deg） */
  yaw: number;
  /** 缩放 */
  zoom: number;
  /** 水平平移量（px） */
  panX?: number;
  /** 垂直平移量（px） */
  panY?: number;
}

export interface Canvas3DStageProps {
  /** 当前画布视图模式，默认由调用方传入 "2d" */
  mode: CanvasViewMode;
  onModeChange?: (mode: CanvasViewMode) => void;
  /** 画布内容（通常是 X6 的 #container） */
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * 默认 3D 视角：参考 le5le 3D 的鸟瞰视角，
 * 约 46° 俯视 + 轻微偏航，配合透视相机形成俯视立体视角。
 */
const DEFAULT_VIEW: Canvas3DView = {
  tilt: 46,
  yaw: -20,
  zoom: 0.82,
  panX: -16,
  panY: 0,
};

const VIEW_LIMITS = {
  tilt: [0, 65],
  yaw: [-70, 70],
  zoom: [0.35, 1.55],
  pan: 2000,
} as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * 整体画布 3D 舞台（2D / 3D 双模式）。
 *
 * X6 仍作为可交互的 DOM/SVG 平面渲染并保留全部编辑能力，
 * 3D 模式下通过 CSS 透视相机把 X6 平面放入 3D 舞台；
 * 背景网格放在同一透视容器内、与 X6 平面共用同一套 CSS 3D 变换（共面），
 * 因此旋转、缩放、平移时背景网格与画布平面严格同步、不会错位。
 * Babylon 只负责 3D 模型图层，因此不需要把 X6 栅格化成贴图，
 * 文本、图表、3D 组件等仍然清晰可交互。
 *
 * 3D 视角操作（参考 le5le 3D）：
 * - 画布外露出的背景：左键拖动旋转视角，右键拖动平移，滚轮缩放；
 * - 画布上：Alt/中键拖动旋转，Alt+滚轮缩放，其余事件留给 X6 编辑。
 */
export function Canvas3DStage({
  mode,
  onModeChange,
  children,
  className,
  style,
}: Canvas3DStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const backdropHostRef = useRef<HTMLDivElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const rawEnvId = useId();
  const envId = useMemo(
    () => `canvas3d-${rawEnvId.replace(/:/g, "")}`,
    [rawEnvId]
  );
  const controllerRef = useRef<Canvas3DEnvironmentController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new Canvas3DEnvironmentController(envId);
  }

  const [view, setView] = useState<Canvas3DView>(DEFAULT_VIEW);
  const [dragging, setDragging] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const is3d = mode === "3d";

  // 记录舞台尺寸，用于按舞台大小计算透视距离（不同尺寸下透视观感一致）。
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const update = () =>
      setStageSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 注册当前舞台的外层 3D 环境，供 3D 模型组件发现并接入。
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return undefined;
    return registerCanvas3DEnvironment(envId, controller);
  }, [envId]);

  // 将模型图层画布交给外层环境（背景网格已改用与 X6 平面相同的 CSS 3D 变换）。
  useEffect(() => {
    const controller = controllerRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!controller || !overlayCanvas) return undefined;
    controller.attach({ overlayCanvas });
    return () => {
      controller.detach();
    };
  }, []);

  // 3D 视角交互：
  // - 背景（平面之外）：左键旋转、右键平移、滚轮缩放，与 le5le 3D 一致；
  // - X6 平面之上：仅 Alt/中键拖动旋转、Alt+滚轮缩放，避免影响画布编辑。
  useEffect(() => {
    if (!is3d) return undefined;
    const plane = planeRef.current;
    const backdrop = backdropHostRef.current;
    if (!plane) return undefined;

    let active: "rotate" | "pan" | null = null;
    let startX = 0;
    let startY = 0;
    let startView = viewRef.current;

    const begin = (type: "rotate" | "pan", event: PointerEvent) => {
      active = type;
      startX = event.clientX;
      startY = event.clientY;
      startView = viewRef.current;
      setDragging(true);
    };

    const onPlanePointerDown = (event: PointerEvent) => {
      if (!(event.button === 1 || (event.button === 0 && event.altKey))) return;
      event.preventDefault();
      event.stopPropagation();
      begin("rotate", event);
    };

    const onBackdropPointerDown = (event: PointerEvent) => {
      if (event.button === 2) {
        event.preventDefault();
        begin("pan", event);
        return;
      }
      if (event.button === 0 && !event.altKey) {
        event.preventDefault();
        begin("rotate", event);
        return;
      }
      if (event.button === 1) {
        event.preventDefault();
        begin("rotate", event);
      }
    };

    const onBackdropContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!active) return;
      event.preventDefault();
      event.stopPropagation();
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (active === "pan") {
        setView({
          ...startView,
          panX: clamp(
            (startView.panX ?? 0) + dx,
            -VIEW_LIMITS.pan,
            VIEW_LIMITS.pan
          ),
          panY: clamp(
            (startView.panY ?? 0) + dy,
            -VIEW_LIMITS.pan,
            VIEW_LIMITS.pan
          ),
        });
        return;
      }
      setView({
        ...startView,
        tilt: clamp(
          startView.tilt - dy * 0.28,
          VIEW_LIMITS.tilt[0],
          VIEW_LIMITS.tilt[1]
        ),
        yaw: clamp(
          startView.yaw + dx * 0.28,
          VIEW_LIMITS.yaw[0],
          VIEW_LIMITS.yaw[1]
        ),
      });
    };

    const finishDrag = (event?: PointerEvent) => {
      if (!active) return;
      if (event) event.stopPropagation();
      active = null;
      setDragging(false);
    };

    const zoomBy = (deltaY: number) => {
      setView((previous) => ({
        ...previous,
        zoom: clamp(
          previous.zoom - deltaY * 0.0012,
          VIEW_LIMITS.zoom[0],
          VIEW_LIMITS.zoom[1]
        ),
      }));
    };

    const onPlaneWheel = (event: WheelEvent) => {
      if (!event.altKey) return;
      event.preventDefault();
      event.stopPropagation();
      zoomBy(event.deltaY);
    };

    const onBackdropWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      zoomBy(event.deltaY);
    };

    plane.addEventListener("pointerdown", onPlanePointerDown, true);
    plane.addEventListener("wheel", onPlaneWheel, { capture: true, passive: false });
    if (backdrop) {
      backdrop.addEventListener("pointerdown", onBackdropPointerDown, true);
      backdrop.addEventListener("wheel", onBackdropWheel, {
        capture: true,
        passive: false,
      });
      backdrop.addEventListener("contextmenu", onBackdropContextMenu);
    }
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", finishDrag, true);
    window.addEventListener("pointercancel", finishDrag, true);

    return () => {
      plane.removeEventListener("pointerdown", onPlanePointerDown, true);
      plane.removeEventListener("wheel", onPlaneWheel, true);
      if (backdrop) {
        backdrop.removeEventListener("pointerdown", onBackdropPointerDown, true);
        backdrop.removeEventListener("wheel", onBackdropWheel, true);
        backdrop.removeEventListener("contextmenu", onBackdropContextMenu);
      }
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", finishDrag, true);
      window.removeEventListener("pointercancel", finishDrag, true);
    };
  }, [is3d]);

  const perspective = Math.round(
    Math.max(1100, Math.max(stageSize.width, stageSize.height, 860) * 1.7)
  );

  const viewportStyle: CSSProperties = is3d
    ? { perspective: `${perspective}px`, perspectiveOrigin: "50% 48%" }
    : {};

  const planeTransform = is3d
    ? `translate3d(${view.panX ?? 0}px, ${view.panY ?? 0}px, 0) rotateX(${view.tilt}deg) rotateY(${view.yaw}deg) scale(${view.zoom})`
    : undefined;

  const planeStyle: CSSProperties = is3d
    ? {
        transform: planeTransform,
        transformStyle: "preserve-3d",
        cursor: dragging ? "grabbing" : "auto",
      }
    : {};

  const backdropPlaneStyle: CSSProperties | undefined = is3d
    ? { transform: planeTransform }
    : undefined;

  const updateView = (patch: Partial<Canvas3DView>) => {
    setView((previous) => ({ ...previous, ...patch }));
  };

  const rotateBy = (deltaYaw: number, deltaTilt: number) => {
    setView((previous) => ({
      ...previous,
      yaw: clamp(previous.yaw + deltaYaw, VIEW_LIMITS.yaw[0], VIEW_LIMITS.yaw[1]),
      tilt: clamp(
        previous.tilt + deltaTilt,
        VIEW_LIMITS.tilt[0],
        VIEW_LIMITS.tilt[1]
      ),
    }));
  };

  return (
    <div
      ref={rootRef}
      data-canvas3d-env={envId}
      className={[styles.stage, is3d ? styles.stage3d : "", className]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      <div
        ref={backdropHostRef}
        className={[styles.backdrop, is3d ? styles.backdrop3d : ""]
          .filter(Boolean)
          .join(" ")}
      />

      <div className={styles.viewport} style={viewportStyle}>
        {is3d && (
          <div
            className={styles.backdropPlane}
            style={backdropPlaneStyle}
            aria-hidden="true"
          >
            <div className={styles.backdropGlow} />
            <div className={styles.backdropGrid} />
          </div>
        )}
        <div
          ref={planeRef}
          className={[styles.plane, is3d ? styles.plane3d : ""]
            .filter(Boolean)
            .join(" ")}
          style={planeStyle}
        >
          {children}
          <div className={styles.modelLayer}>
            <canvas
              ref={overlayCanvasRef}
              data-canvas3d-model-canvas=""
              className={styles.modelCanvas}
            />
          </div>
        </div>
      </div>

      {onModeChange && (
        <div className={styles.toggle}>
          <Segmented
            size="small"
            value={mode}
            options={[
              { label: "2D", value: "2d" },
              { label: "3D", value: "3d" },
            ]}
            onChange={(value) => onModeChange(value as CanvasViewMode)}
          />
        </div>
      )}

      {is3d && (
        <div className={styles.hud}>
          <div className={styles.hudHeader}>
            <span className={styles.hudTitle}>{translate("canvas3d.view")}</span>
            <button
              type="button"
              className={styles.resetBtn}
              onClick={() => setView(DEFAULT_VIEW)}
            >
              {translate("system.reset")}
            </button>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>{translate("canvas3d.tilt")}</span>
            <input
              type="range"
              min={VIEW_LIMITS.tilt[0]}
              max={VIEW_LIMITS.tilt[1]}
              step={1}
              value={view.tilt}
              onChange={(event) =>
                updateView({ tilt: Number(event.target.value) })
              }
            />
            <span className={styles.value}>{view.tilt.toFixed(0)}°</span>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>{translate("canvas3d.rotate")}</span>
            <input
              type="range"
              min={VIEW_LIMITS.yaw[0]}
              max={VIEW_LIMITS.yaw[1]}
              step={1}
              value={view.yaw}
              onChange={(event) =>
                updateView({ yaw: Number(event.target.value) })
              }
            />
            <span className={styles.value}>{view.yaw.toFixed(0)}°</span>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>{translate("canvas3d.zoom")}</span>
            <input
              type="range"
              min={VIEW_LIMITS.zoom[0]}
              max={VIEW_LIMITS.zoom[1]}
              step={0.01}
              value={view.zoom}
              onChange={(event) =>
                updateView({ zoom: Number(event.target.value) })
              }
            />
            <span className={styles.value}>{view.zoom.toFixed(2)}×</span>
          </div>
          <div className={styles.hint}>
            {translate("canvas3d.hint")}
          </div>
        </div>
      )}

      {is3d && (
        <div
          className={styles.compass}
          role="group"
          aria-label={translate("canvas3d.view")}
        >
          <button
            type="button"
            className={`${styles.compassBtn} ${styles.compassUp}`}
            title={translate("canvas3d.tiltUp")}
            aria-label={translate("canvas3d.tiltUp")}
            onClick={() => rotateBy(0, 8)}
          >
            ▲
          </button>
          <button
            type="button"
            className={`${styles.compassBtn} ${styles.compassDown}`}
            title={translate("canvas3d.tiltDown")}
            aria-label={translate("canvas3d.tiltDown")}
            onClick={() => rotateBy(0, -8)}
          >
            ▼
          </button>
          <button
            type="button"
            className={`${styles.compassBtn} ${styles.compassLeft}`}
            title={translate("canvas3d.rotateLeft")}
            aria-label={translate("canvas3d.rotateLeft")}
            onClick={() => rotateBy(-8, 0)}
          >
            ◀
          </button>
          <button
            type="button"
            className={`${styles.compassBtn} ${styles.compassRight}`}
            title={translate("canvas3d.rotateRight")}
            aria-label={translate("canvas3d.rotateRight")}
            onClick={() => rotateBy(8, 0)}
          >
            ▶
          </button>
          <button
            type="button"
            className={`${styles.compassBtn} ${styles.compassReset}`}
            title={translate("canvas3d.resetView")}
            aria-label={translate("canvas3d.resetView")}
            onClick={() => setView(DEFAULT_VIEW)}
          >
            ⟲
          </button>
        </div>
      )}
    </div>
  );
}

export default Canvas3DStage;
