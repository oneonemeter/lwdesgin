import type { Canvas3DBackdrop as BackdropInstance } from "./Canvas3DBackdrop";
import type { Canvas3DModelDescriptor } from "./modelTypes";
import { translate } from "/@/utils/translate";

export interface Canvas3DEnvironmentElements {
  overlayCanvas: HTMLCanvasElement;
}

/**
 * 单个 Canvas3DStage 对应的外层 3D 环境控制器。
 *
 * - 同步存在，负责收集模型注册并延迟启动 Babylon；
 * - 没有 3D 模型时不加载 Babylon（背景网格由 Canvas3DStage 的 CSS 3D 图层绘制）；
 * - 所有模型都注册到同一个 Scene，不再由组件各自创建 Engine。
 */
export class Canvas3DEnvironmentController {
  private elements?: Canvas3DEnvironmentElements;

  private backdrop?: BackdropInstance;

  private starting?: Promise<void>;

  private models = new Map<string, Canvas3DModelDescriptor>();

  private disposed = false;

  private attached = false;

  private disposeTimer?: number;

  constructor(readonly id: string) {}

  attach(elements: Canvas3DEnvironmentElements) {
    if (this.disposed) {
      this.disposed = false;
    }
    this.attached = true;
    if (this.disposeTimer != null) {
      window.clearTimeout(this.disposeTimer);
      this.disposeTimer = undefined;
    }
    this.elements = elements;
    if (this.models.size > 0) {
      void this.ensureStarted();
    }
  }

  async ensureStarted(): Promise<void> {
    if (this.disposed) return;
    if (this.backdrop || this.starting) return this.starting;
    const elements = this.elements;
    if (!elements) return;
    const { overlayCanvas } = elements;
    this.starting = import("./Canvas3DBackdrop")
      .then(({ Canvas3DBackdrop }) => {
        if (this.disposed) return;
        const backdrop = new Canvas3DBackdrop({ overlayCanvas });
        this.backdrop = backdrop;
        this.starting = undefined;
        this.models.forEach((descriptor) => backdrop.addModel(descriptor));
      })
      .catch((error) => {
        this.starting = undefined;
        if (this.disposed) return;
        const message = translate("canvas3d.environmentInitFailed");
        const detail = error instanceof Error ? error.message : String(error);
        console.error(translate("canvas3d.initFailed"), error);
        this.models.forEach((descriptor) =>
          descriptor.onStatus?.({
            loading: false,
            progress: 0,
            demo: false,
            error: message,
            errorDetail: detail,
          })
        );
      });
    return this.starting;
  }

  registerModel(descriptor: Canvas3DModelDescriptor) {
    this.models.set(descriptor.id, descriptor);
    if (this.backdrop) {
      this.backdrop.addModel(descriptor);
    } else {
      void this.ensureStarted();
    }
    return () => {
      if (this.models.get(descriptor.id) !== descriptor) return;
      this.models.delete(descriptor.id);
      this.backdrop?.removeModel(descriptor.id);
    };
  }

  detach() {
    this.elements = undefined;
    this.attached = false;
    if (this.disposeTimer != null) {
      window.clearTimeout(this.disposeTimer);
    }
    // 兼容 React StrictMode 的挂载-卸载-重新挂载序列；真正卸载后再释放环境。
    this.disposeTimer = window.setTimeout(() => {
      this.disposeTimer = undefined;
      if (!this.attached) this.dispose();
    }, 0);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.disposeTimer != null) {
      window.clearTimeout(this.disposeTimer);
      this.disposeTimer = undefined;
    }
    this.models.clear();
    this.backdrop?.dispose();
    this.backdrop = undefined;
  }
}

const environmentRegistry = new Map<string, Canvas3DEnvironmentController>();

export function registerCanvas3DEnvironment(
  id: string,
  controller: Canvas3DEnvironmentController
) {
  environmentRegistry.set(id, controller);
  return () => {
    if (environmentRegistry.get(id) === controller) {
      environmentRegistry.delete(id);
    }
  };
}

export function getCanvas3DEnvironment(id?: string | null) {
  return id ? environmentRegistry.get(id) : undefined;
}
