# 图表组件说明

`chart` 分组现共 14 种图表，全部基于 ECharts 渲染。所有图表均通过纯文本（或 JSON）字段录入数据并带有默认示例，声明 `runtime = { valuePath: [<主数据字段>], valueType: "any" }`，可在运行态通过 `value` 目标绑定变量整体替换数据；不再使用旧的图例编辑器与 `lengendsData` 数据结构。

## 按需加载与产物体积

- `src/plugins/chart/echartsRuntime.ts` 只按需引入实际用到的 14 个图表系列与公共组件（标题、提示框、网格、图例、雷达、单轴、视觉映射、数据缩放、工具箱、标线、Canvas 渲染器），由 `EChart.tsx` 通过 `import()` **动态加载**，不进入首屏主包。
- 演示站点构建（`npm run build:playground`）：ECharts 独立为 `echartsRuntime-*.js`，约 820 kB（gzip 约 274 kB），主包 `index-*.js` 从 6.06 MB 降到 5.10 MB（gzip 1.40 MB）；只有在页面实际出现图表时才加载该分包。
- 组件库构建（`npm run build`）：`vite.lib.config.ts` 将 `echarts` 及其子路径设为 external，`dist` 中只保留约 0.8 kB 的按需注册分包，使用方按依赖安装 ECharts 即可；`dist` 总计约 2.0 MB（`index.js` gzip 约 260 kB）。

## 图表数据格式

### 新增图表

| 组件 | id | 主数据字段 | 默认格式 |
| --- | --- | --- | --- |
| 散点图 / 气泡图 | `shape-scatter` | `points` | 每行 `x,y[,气泡大小[,系列名]]`，或 JSON `[[x,y,size?,series?]]` / `[{ x, y, size?, series? }]` |
| 象形柱图 | `shape-pictorial-bar` | `items` | 每行 `名称\|数值[\|颜色]`，或 JSON 数组 / 对象 |
| 主题河流图 | `shape-theme-river` | `rows` | `categories` 为分类（`\|` 分隔）；`rows` 每行 `时间\|值1\|值2…`，时间建议 `YYYY-MM-DD` |
| 热力图 | `shape-heatmap` | `matrix` | `xLabels` / `yLabels` 为分类；`matrix` 每行对应一个 Y 分类，列值用 `\|` 或逗号分隔 |
| 矩形树图 | `shape-treemap` | `data` | 每行 `路径\|数值`，路径用 `/` 分隔层级，例如 `供暖/一次网\|260`；也支持 JSON 树 |
| 旭日图 | `shape-sunburst` | `data` | 与矩形树图共用层级格式 |
| 桑基图 | `shape-sankey` | `links` | 每行 `源\|目标\|数值`，节点由连线自动推导 |
| K 线图 | `shape-candlestick` | `data` | 每行 `日期,开盘,收盘,最低,最高`；默认红涨绿跌（`upColor` / `downColor` 可改） |

### 经典图表

以下图表同样使用文本字段录入数据，默认示例保存在语言包的 `chart.*.defaultItems` / `chart.line.default*` 键中；数据项第三列颜色、JSON 数组 / 对象写法均受支持。

| 组件 | id | 主数据字段 | 格式 |
| --- | --- | --- | --- |
| 饼图 | `shape-pie` | `items` | 每行 `名称\|数值[\|颜色]`；也支持 JSON 数组或对象 |
| 雷达图 | `shape-radar` | `items` | 每行 `指标\|数值`；`maxValue` 为指标满量程（默认 100） |
| 漏斗图 | `shape-funnelplot` | `items` | 每行 `阶段\|数值[\|颜色]`；漏斗量程自动取最大值 |
| 柱状图 / 条形图 | `shape-bar` | `items` | 每行 `名称\|数值[\|颜色]`；`direction` 可切换横向 |
| 折线图 | `shape-line` | `rows` | `categories` 为系列名（`\|` 分隔）；`rows` 每行 `时间\|值1\|值2…`，列顺序对应系列 |

### 坐标轴与数据项样式

带 X / Y 坐标轴的图表（折线、柱状、散点、象形柱、热力图、K 线）共用两组配置字段：

- **坐标轴**（`chartAxisFields`）：`xAxisShow` / `yAxisShow`（显示坐标轴）、`xAxisColor` / `yAxisColor`（轴线颜色）、`xAxisFontColor` / `yAxisFontColor`（轴文字颜色）、`xAxisBound` / `yAxisBound`（留白）。
- **数据项**（`chartDataItemStyleFields`）：`itemColor`（数据项主色，默认 `#386db3`；多系列时作用于首个系列/首项，其余沿用色板）、`itemColors`（分项颜色，按面板列出各数据项并逐项取色，可选）、`itemFontColor`（数据项字体颜色，控制数据标签、柱状图分类文字等）、`itemFontSize`（数据项字号，默认 12）、`itemFontFamily`（数据项字体）。
- **分项颜色**（`itemColors`，字段类型 `itemColors`，默认 `{}`）：属性面板的“分项颜色”会列出当前数据项并逐个提供取色器，只记录被单独覆盖的项（可点“恢复默认”清除）。颜色优先级为 `itemColors`（按数据项名称，其次序号）> 数据内联颜色（`items` 第三列 / JSON `color`）> `itemColor` 与默认色板。支持图表：饼图、柱状图/条形图、漏斗图、象形柱图、折线图（系列）、主题河流图（分类）、散点图（有系列名按系列，无系列名按散点逐点）、桑基图（节点）、矩形树图/旭日图（顶层节点，子节点继承颜色）。

热力图使用 `lowColor` / `highColor` 控制渐变色带，K 线图使用 `upColor` / `downColor` 控制涨跌颜色，这两类图表不提供 `itemColor`，但保留数据项字体颜色、字号与字体配置；雷达图由 `areaColor` 控制填充颜色，同样提供字体颜色、字号与字体配置；仪表盘没有分项颜色。

其余图表（饼图、漏斗图、主题河流图、矩形树图、旭日图、桑基图）也统一提供 `itemColor`（主色/首个系列颜色）、`itemFontColor`、`itemFontSize`、`itemFontFamily`，作用于数据标签、图例等文字；仪表盘使用原有的 `chartColor` / `chartSize`（数值）与 `scaleColor` / `scaleSize`（刻度）。

> 热力图为直角坐标系分类轴图表，依赖轴留白来定位色块，因此不提供 `xAxisBound` / `yAxisBound` 开关，生成配置时始终使用 `boundaryGap: true`，避免关闭留白后图形空白。

所有新增图表共用标题（`chartTitleFields`）、提示框（`chartTooltipFields`）、标签（`chartLabelFields`）与单位字段，标签可通过 `isShow` 单独关闭；数据解析位于 `src/plugins/chart/chartData.ts`，ECharts 选项生成位于 `src/plugins/chart/chartOptions.ts`，均有独立单测覆盖（`test/ChartWidgets.test.ts`）。
