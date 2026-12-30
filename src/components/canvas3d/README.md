# 外层 3D 环境（Canvas3DStage）

`Canvas3DStage` 提供一个 2D/3D 双模式的外层环境。X6 画布仍以可交互的 DOM/SVG 平面存在；3D 模式下通过 CSS 3D 变换把 X6 平面放入 3D 舞台。

> 大屏页面的推荐用法：设计器与展示器已固定为 2D 平面画布，3D 场景请使用画布内的「3D 视口」组件（见 `src/plugins/3d/README.md`），只有视口内部旋转/缩放，两侧 2D 组件保持平面。`Canvas3DStage` 保留作旧的整页 3D 模式与「冷水机组」内嵌模型的兼容层。

**所有 3D 模型组件共享这里的一个 Babylon Engine / Scene，不再各建一套 3D 环境。**

## 架构

```text
Canvas3DStage
├─ backdrop（X6 平面之外的交互/底色层）
├─ viewport（CSS perspective）
│  ├─ backdrop plane            背景网格与辉光，和 X6 平面共用同一套 CSS 3D 变换
│  └─ X6 plane (CSS 3D)
│     ├─ #container             X6 画布
│     └─ model layer canvas     共享模型图层，所有 3D 模型在此渲染
├─ Canvas3DEnvironmentController
└─ Canvas3DBackdrop             一个隐藏 master canvas + 模型图层注册 view
```

### 为什么使用注册视图

- 3D 模型需要在 X6 平面内按节点位置显示；
- 背景网格已改为和 X6 平面共面的 CSS 3D 图层，不再单独使用 3D 相机；
- 模型图层共享外层 Engine/Scene，并输出到模型画布，因此使用 Babylon `Engine.registerView`。

`Canvas3DBackdrop` 使用隐藏主画布运行一个 Engine，只注册模型视图：

- `overlayView`：正交模型相机，只渲染模型图层（layerMask 2）。

3D 模型相机把画布本地像素映射到世界坐标，模型按 X6 节点的位置/尺寸摆放。由于模型图层画布位于 X6 平面 DOM 内，模型会跟随画布倾斜/缩放。

## 3D 模型接入

`ChillerView` 不创建 Engine/Scene/Camera，只向最近的外层环境注册一个 `Canvas3DModelDescriptor`：

```ts
interface Canvas3DModelDescriptor {
  id: string;
  getSettings: () => Canvas3DModelSettings;
  getPlacement: () => Canvas3DModelPlacement | null;
  onStatus?: (status: Canvas3DModelStatus) => void;
}
```

模型组件可以同时注册多个，外层环境统一加载、摆放、旋转和播放动画。

摆放时 `getPlacement` 返回的坐标以模型图层画布（带 `data-canvas3d-model-canvas` 标记的 canvas）左上角为原点；X6 的分页居中/滚动/平移会让 `graph.container` 相对舞台产生偏移，组件需用 `graph.container` 与模型画布的布局偏移补正（见 `ChillerView.tsx`）。

光照方面，`Canvas3DBackdrop` 提供半球光、顶光和从观察者前上方照向模型的主光，避免模型朝向相机的正面发黑。内置冷水机组默认以约 45° 俯视的 3/4 视角展示（`CHILLER_DEFAULT_VIEW` / `CHILLER_VIEW`），并在生成后按包围盒居中；`Canvas3DModelSettings.viewYaw / viewPitch`（度）可覆盖默认视角，冷水机组组件会保存并沿用用户调整后的视角。

### 生命周期

- 页面没有 3D 模型：不加载 Babylon（背景网格为 CSS 3D 图层，无需 Babylon）。
- 出现第一个 3D 模型：启动外层环境。
- 模型组件卸载：只移除对应模型，不影响其他模型和外层环境。
- 舞台卸载后释放 Engine/Scene 与所有模型。

## 使用方法

```tsx
import { useState } from "react";
import { Canvas3DStage, type CanvasViewMode } from "lwdesgin";

function MyCanvas() {
  const [mode, setMode] = useState<CanvasViewMode>("2d");

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <Canvas3DStage mode={mode} onModeChange={setMode}>
        <div id="container" style={{ width: "100%", height: "100%" }} />
      </Canvas3DStage>
    </div>
  );
}
```

## Props

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `mode` | `"2d" \| "3d"` | 当前画布视图模式 |
| `onModeChange` | `(mode) => void` | 传入后显示 2D/3D 切换控件 |
| `children` | `ReactNode` | X6 画布容器 |
| `className` / `style` | 普通属性 | 透传到舞台根节点 |

## 操作

- 默认视角：约 46° 俯视、水平 -20°、缩放 0.82，并启用 CSS 透视投影，参考 le5le 3D 的鸟瞰视角。
- 背景（X6 平面之外露出的区域）：左键拖动旋转视角、右键拖动平移、滚轮缩放。
- X6 画布上：Alt/中键拖动旋转视角、Alt+滚轮缩放；其余操作仍交给 X6 编辑。
- 右下角视角罗盘：▲/▼ 调整俯视角、◀/▶ 旋转、中心按钮重置视角。
- 左上角 HUD：倾斜 / 旋转 / 缩放滑块与重置按钮。
- 背景网格与辉光位于同一个透视容器内，并与 X6 平面共用同一套 CSS 3D 变换（`Canvas3DView`），旋转、缩放、平移时两者严格共面同步。
- 视角状态：`tilt`（俯视角）、`yaw`（水平旋转）、`zoom`（缩放），可选 `panX`/`panY`（平移像素）。

## 目录

- `Canvas3DStage.tsx`：外层舞台、背景网格层、视图控制和 X6 平面。
- `Canvas3DBackdrop.ts`：共享 Engine/Scene、模型相机视图。
- `Canvas3DModelLayer.ts`：多模型管理、GLB/GLTF 加载、内置冷水机组预设、摆放与动画。
- `chillerModel.ts`：程序化冷水机组模型、默认视角与视角归一化（`normalizeChillerViewYaw/Pitch`）、报警/故障/开/关四态配色动画。
- `Canvas3DEnvironment.ts`：模型注册、延迟启动、环境登记表。
- `modelTypes.ts`：模型描述/设置/状态/摆放类型。
- `Canvas3DStage.module.less`：舞台样式。

## 接入位置

- 设计器：`src/shell/DesignerPage.tsx`。
- 展示器：`src/components/viewer/index.tsx`。
- 库入口：`src/index.ts`。
