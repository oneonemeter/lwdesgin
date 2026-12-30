import { Engine } from "@babylonjs/core/Engines/engine";
import "@babylonjs/core/Engines/AbstractEngine/abstractEngine.views";
import { Scene } from "@babylonjs/core/scene";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Canvas3DModelLayer } from "./Canvas3DModelLayer";
import { createEnvironmentTexture } from "./environmentTexture";
import type { Canvas3DModelDescriptor } from "./modelTypes";
import { translate } from "/@/utils/translate";

/**
 * 外层 3D 环境。
 *
 * 背景网格已改为与 X6 平面共面的 CSS 3D 图层（见 Canvas3DStage），
 * 这里只保留一个不可见的 Engine 主画布 + 模型图层注册视图：
 * - overlayView：位于 X6 平面内部/上方的模型图层，所有 3D 模型共享。
 *
 * 3D 模型组件不再创建 Engine/Scene/Camera，只通过 Canvas3DModelLayer 注册模型。
 */
export class Canvas3DBackdrop {
  private engine: Engine;

  private scene: Scene;

  private modelLayer: Canvas3DModelLayer;

  private overlayCanvas: HTMLCanvasElement;

  private masterCanvas: HTMLCanvasElement;

  private disposed = false;

  private handleVisibility = () => {
    if (this.disposed) return;
    if (document.hidden) this.engine.stopRenderLoop(this.renderFrame);
    else this.engine.runRenderLoop(this.renderFrame);
  };

  private renderFrame = () => {
    if (this.disposed) return;
    this.modelLayer.update();
    this.scene.render();
  };

  constructor(options: { overlayCanvas: HTMLCanvasElement }) {
    this.overlayCanvas = options.overlayCanvas;

    // Engine 主画布隐藏；真正显示的是注册到模型图层的视图画布。
    this.masterCanvas = document.createElement("canvas");
    this.masterCanvas.style.display = "none";

    this.engine = new Engine(
      this.masterCanvas,
      true,
      {
        preserveDrawingBuffer: true,
        stencil: false,
        powerPreference: "high-performance",
        failIfMajorPerformanceCaveat: false,
      },
      false
    );
    this.engine.setHardwareScalingLevel(
      1 / Math.min(Math.max(window.devicePixelRatio || 1, 1), 2)
    );

    this.scene = new Scene(this.engine);
    // 透明清屏：模型图层叠加在 X6 平面之上，无模型区域露出画布内容。
    this.scene.clearColor = new Color4(0.015, 0.03, 0.065, 0);
    this.scene.environmentIntensity = 0.65;

    const hemi = new HemisphericLight(
      "canvas3d-hemi",
      new Vector3(0.2, 1, 0.3),
      this.scene
    );
    hemi.intensity = 0.55;
    hemi.diffuse = new Color3(0.72, 0.82, 1);
    hemi.groundColor = new Color3(0.06, 0.1, 0.18);

    const dir = new DirectionalLight(
      "canvas3d-dir",
      new Vector3(-0.4, -1, -0.5),
      this.scene
    );
    dir.position = new Vector3(10, 18, 10);
    dir.intensity = 1.05;

    // 模型主光：从观察者前上方打向模型，保证朝向相机的正面和顶面有足够亮度。
    const frontLight = new DirectionalLight(
      "canvas3d-front",
      new Vector3(0.38, -0.62, 0.72).normalize(),
      this.scene
    );
    frontLight.intensity = 1.05;
    frontLight.diffuse = new Color3(1, 0.98, 0.95);

    try {
      const environment = createEnvironmentTexture(this.scene);
      this.scene.environmentTexture = environment;
    } catch (error) {
      console.warn(translate("canvas3d.reflectionFailed"), error);
    }

    this.modelLayer = new Canvas3DModelLayer(this.scene, this.overlayCanvas);

    this.engine.registerView(
      this.overlayCanvas,
      this.modelLayer.getCamera(),
      true
    );

    this.engine.runRenderLoop(this.renderFrame);
    document.addEventListener("visibilitychange", this.handleVisibility);
  }

  addModel(descriptor: Canvas3DModelDescriptor) {
    this.modelLayer.addModel(descriptor);
  }

  removeModel(id: string) {
    this.modelLayer.removeModel(id);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.engine.stopRenderLoop(this.renderFrame);
    document.removeEventListener("visibilitychange", this.handleVisibility);
    this.modelLayer.dispose();
    try {
      this.scene.dispose();
    } catch {
      // ignore
    }
    try {
      this.engine.dispose();
    } catch {
      // ignore
    }
    this.masterCanvas.remove();
  }
}
