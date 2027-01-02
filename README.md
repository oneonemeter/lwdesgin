# LW Design

轻量组态设计器，基于 React、TypeScript、Ant Design 与 AntV X6。
组件库、画布、属性面板、3D 舞台和运行时 Viewer 都从同一个组件协议出发。

## 安装与使用

```bash
npm install lwdesgin
# 或 pnpm add lwdesgin
```

`lwdesgin` 为 ESM 包，使用方需要自行安装 peer 依赖：`react`、`react-dom`、
`antd`、`@ant-design/icons`、`@antv/x6`。

```tsx
import { DesignerPage } from "lwdesgin";
import "lwdesgin/style.css";

export default function App() {
  return <DesignerPage />;
}
```

设计器会撑满父容器，宿主页面需要给根节点设置高度（例如
`html, body, #root { width: 100%; height: 100%; margin: 0; }`）。
挂载后会自动加载内置组件，空白工程可以直接从左侧组件栏拖入组件。

Vite 项目的插件入口为 `lwdesgin/vite-plugin`：

```ts
import { lwDesignAutoPlugins } from "lwdesgin/vite-plugin";
```

在线示例：<https://oneonemeter.github.io/lwdesgin/>。

## 许可证与贡献

本项目基于 [Apache License 2.0](./LICENSE) 开源。

参与贡献前请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。提交代码时请使用
`git commit -s` 附加 DCO 1.1 签署，每个提交都需要包含与作者邮箱一致的
`Signed-off-by`，PR 会通过 `.github/workflows/dco.yml` 自动检查。

## 常用命令

```bash
pnpm install
pnpm dev                 # 启动 playground 设计器
pnpm dev:example         # 启动简易组件示例 http://localhost:5180
pnpm test                # 运行组件开发单元测试
pnpm lint
pnpm build               # 构建组件库与类型声明
pnpm build:playground
```

## 开发一个新组件

新组件继承 `CommonComponentPlugin`，只需要描述组件本身：

```tsx
import { AttributeType, CommonComponentPlugin } from "lwdesgin";
import icon from "./simple-card.svg";

export class SimpleCard extends CommonComponentPlugin {
  id = "simple-card";
  name = "简易卡片";
  group = "示例组件";
  icon = icon;
  fields = [
    {
      key: "title",
      label: "标题",
      type: AttributeType.TextInput,
      defaultValue: "Hello LW Design",
    },
  ];

  render({ values }) {
    return <div>{String(values.title)}</div>;
  }
}
```

基类会自动完成以下工作：

- 根据 `icon` 生成组件库缩略节点 `displayMetaData`，开发者不需要手写 `xlinkHref` 之外的结构；
- 根据 `fields` 生成默认 `values` 和真实节点 `realMetaData`；
- 注册 X6 React shape；
- 把 `fields` 暴露给右侧属性面板。

属性编辑器类型使用枚举，例如 `AttributeType.TextInput`、`AttributeType.ColorInput`；
组件库分组 `group` 是完全开放的 `string`，开发者可以自定义。属性字段也可以用
`text`、`number`、`color` 等工厂函数声明。

如果希望 `render` 里的 `values` 有精确类型，可以给基类传一个泛型：

```ts
class SimpleCard extends CommonComponentPlugin<{ title: string }> {
  render({ values }) {
    return values.title; // string
  }
}
```

### 注册与显示开关

`CommonComponentPlugin` 提供两个默认开启的开关：

```ts
class SimpleCard extends CommonComponentPlugin {
  /** 是否注册；默认 true；false 时跳过 shape 注册和组件库注册 */
  registered = true;
  /** 是否在组件库显示；默认 true；仅在 registered 为 true 时生效 */
  visible = true;
}
```

- `registered = false`：组件完全不注册；
- `registered = true` 且 `visible = false`：shape 仍注册，已有画布中的节点可正常渲染，
  但组件不会出现在组件库中；
- 两个字段都不填写时：默认注册并显示。

### 隐藏内置分组

组件栏的 5 个内置分组（`basic` 基础、`form` 表单、`chart` 图表、`screen` 大屏、`3d` 三维）支持按分组整体隐藏，
由开发按需控制是否显示：

```ts
import { pluginManager } from "lwdesgin";

// 批量指定不显示的分组（支持 key 或分组显示名）；传空数组恢复显示
pluginManager.setHiddenGroups(["chart", "3d"]);

// 单个分组开关
pluginManager.setGroupHidden("form", false);

// 查询当前隐藏状态与列表
pluginManager.isGroupHidden("chart"); // true
pluginManager.getHiddenGroups(); // ["chart", "3d"]
```

也可以通过全局对象调用：`window.LWDesign?.setHiddenGroups(["chart"])`、
`window.LWDesign?.setGroupHidden("chart", true)`。

- 仅影响组件栏展示，内置 shape 仍保持注册，已有画布中的节点可正常渲染；
- 隐藏分组同时会从组件栏排序与 `getByGroup()` 结果中移除，不影响 `pluginManager.get(id)`；
- 内置分组 key 常量 `BUILTIN_GROUP_KEYS` 与类型 `BuiltinGroupKey` 从包入口导出。

内置组件已经统一继承 `CommonComponentPlugin`：

- 表单、图表和 3D 组件的字段都直接声明在各自组件文件中；
- 图表公共字段通过 `chart/commonFields` 提供的 helper 复用；
- 基础图形直接继承 `CommonComponentPlugin`，通过 `nodeShape` 使用 X6 原生 shape，
  不需要注册 React shape。

内置组件通过 `import.meta.glob` 自动扫描 `src/plugins/**/index.{ts,tsx}`，
新增组件通过 `registered` 和 `visible` 控制注册与显示。
新增图表组件时，字段直接写在组件文件中；`chartTitleFields`、`chartLegendField`、
`chartTooltipFields` 等公共字段 helper 也可以从 `lwdesgin` 直接导入。

### 定制元数据

默认行为来自基类，定制通过继承覆写完成：

```ts
protected buildDisplayMetaData(realMetaData: NodeMetadata) {
  const meta = super.buildDisplayMetaData(realMetaData);
  return { ...meta, width: 48, height: 48 };
}

protected buildRealMetaData() {
  return {
    ...super.buildRealMetaData(),
    width: 180,
    height: 72,
  };
}
```

### 注册组件

```ts
import { pluginManager } from "lwdesgin";

pluginManager.register(new SimpleCard());
```

注册后再挂载 `DesignerPage` 或 `Viewer`，组件库中会自动出现新组件。
内置组件的加载与扩展组件的注册互不覆盖。

业务项目可以通过 Vite 插件自动扫描多个组件目录，入口代码不需要再写
`import.meta.glob`：

```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { lwDesignAutoPlugins } from "lwdesgin/vite-plugin";

export default defineConfig({
  plugins: [
    react(),
    lwDesignAutoPlugins(),
  ],
});
```

不传 `folders` 时默认扫描项目根目录下的 `plugins` 与 `src/plugins`；
需要自定义位置或同时扫描多个目录时，再传入 `folders` 数组：

```ts
lwDesignAutoPlugins({
  folders: ["./src/components", "./src/widgets"],
});
```

插件会把自动加载脚本注入 HTML 入口，并递归扫描指定文件夹下的
`tsx / ts / jsx / js` 组件文件；也可以在选项中通过 `extensions` 自定义扩展名。
如果项目无法使用 Vite 插件，仍可手动调用
`pluginLoader.loadFromModules(import.meta.glob([...], { eager: true }))`。

完整示例见 [examples/simple-component](examples/simple-component/README.md)，
示例通过 `lwDesignAutoPlugins` 自动发现 `components` 目录下的组件，
不需要手动注册或把节点写到页面数据中。
该类组件的单元测试见 [test/ComponentPlugin.test.ts](test/ComponentPlugin.test.ts)。

## 可操作运行时

包含组态设计、大屏展示与页面运行能力：页面配置的组件可以在预览时真正响应操作
并互相联动。

### 页面数据与交互

在设计器右侧「数据与交互」页签（页面属性）中配置：

- **变量**：`key`、类型（string / number / boolean / any）、初始值、作用域
  （`page` 切页重置 / `global` / `session` 跨页保留）；
- **页面事件**：`load`（页面加载）、`leave`（页面离开）；
- **变量监听**：监听某个变量，满足条件表达式时执行动作，可用于级联联动；
- **数据源**：
  - `simulate`：按正弦波 / 斜坡 / 随机 / 阶梯 / 交替 / 常量生成模拟数据并写入变量；
  - `local`：不主动产生数据，可由调试面板或 `callSource` 动作写入；
- **大屏设置**：主题（`dark` / `light` / `industrial`）、缩放适配（`contain` / `stretch`）、
  多页轮播间隔。

### 组件交互

选中组件后，右侧「交互」页签可配置：

- **数据绑定**：目标支持值、显示（visible）、禁用（disabled）、填充色、文字颜色；
  表达式使用受限解析器（不执行任意 JS），支持算术/比较/逻辑/三元、`a.b`、`a[0]`
  与内置安全函数（`abs` `round` `clamp` `formatNumber` `if` `now` 等）；
- **双向绑定**：值绑定表达式为变量名且模式为双向时，开关、输入框等组件修改会写回变量；
- **事件**：`click`、`dblclick`、`change`，动作支持设置变量、取反变量、切换页面、
  打开链接、消息提示、重置变量、写入数据源（`callSource`）。

所有内置组件都统一注入「基础样式」字段：`baseFill` 基础填充色、边框（`baseStroke` 颜色、`baseStrokeWidth` 宽度、`baseStrokeStyle` 实线/虚线/点线）、`baseRadius` 圆角、`baseOpacity` 不透明度，以及阴影（`baseShadow` 开关 + 颜色/模糊/水平与垂直偏移）。默认值保持透明、无边框、无圆角、无阴影，不改变旧工程外观；运行时 `fill` 绑定优先于 `baseFill`。React 组件由外壳统一样式层渲染，原生 X6 图形映射到 SVG attrs。原生基础图形不再显示旧的「样式」区域，仅将字体大小/颜色与多边形顶点并入「数据」分组；轮播图默认不带图片，未配置图片时显示占位提示。详见 [docs/base-style.md](docs/base-style.md)。

### 大屏组件

`screen` 分组内置指标卡、进度条、状态标签、标题栏、面板卡片、跑马灯、数据表格、
时钟/日期/倒计时、内嵌网页、视频播放、富文本等组件，可在无数据源时通过变量与
模拟数据完成可交互的大屏。

### 图表组件

`chart` 分组内置 14 种 ECharts 图表（折线、柱状、饼图、雷达、漏斗、仪表盘，以及散点气泡、象形柱、主题河流、热力、矩形树、旭日、桑基、K 线）。全部图表统一以文本或 JSON 字段录入数据并自带默认示例，支持运行时绑定；带坐标轴的图表共用 X / Y 轴显示、轴线与文字颜色配置；所有图表均提供数据项颜色、字体颜色、字号与字体配置（含雷达图指标文字），多数据项图表还支持在属性面板按数据项单独设置颜色（`itemColors`，覆盖 `itemColor` 色板与数据内联颜色）；热力图固定分类轴留白避免色块空白；图例编辑器的 `lengendsData` 结构已不再被图表使用。ECharts 已改为按需注册并通过动态 `import()` 加载，不进入首屏主包；组件库构建将 ECharts 外部化，详见 [docs/charts.md](docs/charts.md)。

## 外观与国际化

- **换肤**：设计器页签栏右侧可在暗色 / 亮色之间切换（记忆在 `localStorage["lw-theme"]`），
  画布、组件库、属性面板与运行时预览同步变化；大屏页面另支持 `dark` / `light` /
  `industrial` 三种运行时主题（页面「数据与交互」→ 大屏设置）。
- **中英文切换**：设计器页签栏右侧 `EN / 中文` 按钮实时切换界面语言、antd 文案、
  组件库与属性字段名称（记忆在 `localStorage["lang"]`）。
- **常用色板**：颜色选择器预设色已更新为暗色大屏常用配色（深色底、科技青/蓝、
  状态色与中性文字色），可在 `src/components/common/presetColors.ts` 中维护。

## 工程导入导出与示例工程

页签栏右侧提供「导入」「导出」「导出图片」：

- **导出**：把当前工程（全部页面、页面运行时、画布节点与画布设置）保存为 `.lwd` 文件；
  文件以 `LWDESIGN` 标识头开始，载荷为 gzip 压缩的工程 JSON（示例大屏工程压缩后约 4KB）。
- **导出图片**：打开导出对话框，可修改文件名、分辨率（1x/2x/3x/4x 倍率或自定义宽高，默认 2x）、
  是否透明背景（PNG 保留透明通道）以及是否内嵌工程数据（默认开启）。图片渲染后做无损重压缩
  （示例大屏 2x 约 954KB → 484KB），内嵌的工程数据以 `.lwd` 容器经 Base64 编码写入 PNG 的
  `iTXt` 文本块，可再次导入还原工程；关闭内嵌后导出的图片仅作普通图片使用。
- **导入**：选择 `.lwd` 文件或设计器导出的 PNG，确认后替换当前工程。导入只接受 `.lwd` 容器格式：
  `.lwd` 容器会校验 `LWDESIGN` 标识头、容器版本、gzip 解压与原始长度；PNG 内嵌数据同样走这套校验。
  旧版 JSON 工程文件（包括带 `format: "lwdesgin-project"` 标识的 JSON）、裸 `AppConfig` 与普通图片
  一律拒绝。

`.lwd` 容器头部 16 字节：`LWDESIGN` 标识、容器版本、压缩方式（1 = gzip）、2 字节保留、
原始 JSON 字节长度（uint32 小端），其后为 gzip 压缩的载荷
`{ format: "lwdesgin-project", version: 1, exportedAt, appConfig }`；
`appConfig` 为完整 `AppConfig`（`pages[].pageData` 是 X6 画布 JSON，`runtime`
为页面运行时配置）。

示例工程位于 [`examples/heating-station-demo.lwd`](examples/heating-station-demo.lwd)（`.lwd` 工程文件，约 4KB），
为**深色科技风三列监控大屏**（1920×1080：顶部标题与时钟、4 个指标卡、左中右三列面板、
底部公告），运行时由 `simulate` 数据源、变量绑定与 watcher 驱动。启动 `pnpm dev`
后在页签栏点击「导入」选择该文件即可查看，点击工具栏「预览」运行数据模拟。

用现有组件复刻该风格的评估结论：

| 维度 | 结论 | 说明 |
| --- | --- | --- |
| 布局骨架 | 可以 | 面板卡片、标题栏、指标卡、时钟、跑马灯、富文本可拼出三列监控大屏 |
| 图表 | 可以 | 折线 / 柱状 / 饼图（含环形）/ 雷达 / 漏斗 / 仪表盘 / 散点气泡 / 象形柱 / 主题河流 / 热力 / 矩形树 / 旭日 / 桑基 / K 线共 14 种；图例、坐标轴、提示框均可配色 |
| 指标与状态 | 可以 | 指标的环形 / 条形进度条、状态标签（按状态词自动着色与本地化） |
| 数据展示 | 可以 | 数据表格（列定义、分页、斑马纹、自动滚动）、警告提示、跑马灯、时钟 / 日期 / 倒计时 |
| 视觉主题 | 可以 | 运行时暗 / 亮主题 token + 组件级颜色字段；示例按主题色板逐项覆盖图表与进度条配色 |
| 交互 | 可以 | 模拟数据源、单向 / 双向绑定、watcher 联动、事件动作、调试面板改变量；滑动条、日期选择可写回变量 |
| 装饰性图元 | 需扩展 | 没有科技边框角标、地图、3D 场景、复杂拓扑等专用装饰图元；可用富文本 / 内嵌网页或基于 `CommonComponentPlugin` 自定义组件补齐 |

示例文件与工程导入导出解析同时作为回归用例（`test/ProjectFile.test.ts`），校验组件覆盖、
表达式合法性、格式兼容与 watcher 联动。
