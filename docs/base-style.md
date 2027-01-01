# 基础样式

所有内置组件（以及继承 `CommonComponentPlugin` 的第三方组件）都会自动注入一组「基础样式」字段，统一控制组件最外层的填充、边框、圆角、不透明度与阴影，不需要每个组件重复声明。字段定义位于 `src/components/attrs/schema/baseStyle.ts`。

## 字段清单

| 字段键 | 标签 | 控件 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `baseFill` | 基础填充色 | 颜色 | `transparent` | 组件背景填充；运行时 `fill` 绑定优先于该值 |
| `baseStroke` | 边框颜色 | 颜色 | `transparent` | 选择非透明颜色后，边框宽度与线型字段才会出现 |
| `baseStrokeWidth` | 边框宽度 | 数字（0–20） | `1` | 0 表示不显示边框 |
| `baseStrokeStyle` | 边框线型 | 下拉 | `solid` | 支持实线（solid）、虚线（dashed）、点线（dotted） |
| `baseRadius` | 圆角 | 数字（0–200） | `0` | 外框圆角半径（px），同时裁剪组件内容；原生图形仅矩形支持 |
| `baseOpacity` | 不透明度 | 数字（0–100） | `100` | 作用于组件内容与基础样式的外层整体透明度 |
| `baseShadow` | 阴影 | 开关 | `false` | 开启后显示阴影颜色、模糊与偏移字段 |
| `baseShadowColor` | 阴影颜色 | 颜色 | `#00000059` | 支持颜色自带的透明度 |
| `baseShadowBlur` | 阴影模糊 | 数字（0–100） | `12` | CSS 阴影模糊半径；原生图形换算为 SVG `stdDeviation` |
| `baseShadowX` | 阴影水平偏移 | 数字（-100–100） | `0` | 正值向右 |
| `baseShadowY` | 阴影垂直偏移 | 数字（-100–100） | `4` | 正值向下 |

默认值全部保持“不改变原有外观”：旧工程无需迁移，新建节点也不会因为注入基础样式而出现边框或阴影。

## 渲染方式

- **React 组件（`shape-*`）**：由 `RuntimeComponentShell` 在外层渲染三个层次：
  1. 背景/阴影层（位于内容下方，`pointer-events: none`）；
  2. 组件内容（圆角大于 0 时裁剪圆角）；
  3. 边框层（位于内容上方，`pointer-events: none`），避免组件自身的不透明背景盖住边框。
- **原生 X6 图形（rect、circle、polygon、path 等）**：由 `X6AttributePanel` 调用 `applyNativeBaseStyle` 映射到 SVG attrs：`body/fill`、`body/stroke`、`body/strokeWidth`、`body/strokeDasharray`、`body/rx`/`body/ry`（仅 rect）、`body/style` + `text/style`（opacity）、`body/filter`（`dropShadow` 滤镜）。
  - 首次选中节点时只写入非默认值，避免把默认基础样式写入节点而覆盖原生图形自带的描边；
  - 边框线型映射：实线不设置虚线，虚线 `[6, 4]`，点线 `[1, 4]`。

### 与原生基础图形的关系

原生基础图形（矩形、圆形、多边形、箭头等）不再显示旧的「样式」区域：填充、边框（颜色/宽度/线型）、圆角（矩形写入 `rx/ry`）、不透明度与阴影统一由基础样式控制。其中不与基础样式重复的参数已合并到「数据」分组：

- `fontSize`：字体大小，写入 `text/fontSize`；
- `fontColor`：字体颜色，写入 `text/fill`；
- `points`：多边形顶点形状（仅多边形），写入 `body/refPoints`。

「数据」下的自定义数据 JSON 同步改为输出 `base*` 字段，不再重复输出旧的 `stroke` / `strokeWidth` / `fill` / `rectType`；在 JSON 中修改 `base*` 并应用后，也会即时同步到原生图形的 SVG attrs。

## 优先级与限制

- 填充优先级：运行时 `fill` 绑定 > `baseFill` > 组件自身默认样式。
- 组件自身带有内部背景或边框（如部分大屏卡片、视频、内嵌网页）时，基础填充位于其内部背景之下，基础边框绘制在最外层，因此可能与组件自带的边框叠加；这类组件外观仍需结合组件自身字段调整。
- 基础样式只作用于组件内容（图表为 ECharts 画布、表单为原生控件），不会改写组件内部文字/数据项样式；文字样式仍由各组件字段或运行时 `color` 绑定控制。
- `baseOpacity` 与运行时 `disabled` 的 0.6 透明度相乘。

## 对外导出

`lwdesgin` 导出 `baseStyleFields`、`baseFillField`、`BASE_FILL_KEY`、`BASE_STYLE_KEYS`、`BASE_STYLE_DEFAULTS`、`isBaseStyleKey`、`resolveBaseStyle`、`applyNativeBaseStyle`，可用于自定义属性面板或自定义图形外壳。
