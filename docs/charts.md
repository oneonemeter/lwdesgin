# 图表组件说明

`chart` 分组现共 14 种图表，全部基于 ECharts 渲染。新增的 8 种图表（散点图、象形柱图、主题河流图、热力图、矩形树图、旭日图、桑基图、K 线图）采用纯文本字段录入数据，并声明 `runtime = { valuePath: [<主数据字段>], valueType: "any" }`，可在运行态通过 `value` 目标绑定变量整体替换数据。

## 按需加载与产物体积

- `src/plugins/chart/echartsRuntime.ts` 只按需引入实际用到的 14 个图表系列与公共组件（标题、提示框、网格、图例、雷达、单轴、视觉映射、数据缩放、工具箱、标线、Canvas 渲染器），由 `EChart.tsx` 通过 `import()` **动态加载**，不进入首屏主包。
- 演示站点构建（`npm run build:playground`）：ECharts 独立为 `echartsRuntime-*.js`，约 820 kB（gzip 约 274 kB），主包 `index-*.js` 从 6.06 MB 降到 5.10 MB（gzip 1.40 MB）；只有在页面实际出现图表时才加载该分包。
- 组件库构建（`npm run build`）：`vite.lib.config.ts` 将 `echarts` 及其子路径设为 external，`dist` 中只保留约 0.8 kB 的按需注册分包，使用方按依赖安装 ECharts 即可；`dist` 总计约 2.0 MB（`index.js` gzip 约 260 kB）。

## 新增图表数据格式

| 组件 | id | 主数据字段 | 默认格式 |
| --- | --- | --- | --- |
| 散点图 / 气泡图 | `shape-scatter` | `points` | 每行 `x,y[,气泡大小[,系列名]]`，或 JSON `[[x,y,size?,series?]]` / `[{ x, y, size?, series? }]` |
| 象形柱图 | `shape-pictorial-bar` | `items` | 每行 `名称\|数值`，或 JSON 数组 / 对象 |
| 主题河流图 | `shape-theme-river` | `rows` | `categories` 为分类（`\|` 分隔）；`rows` 每行 `时间\|值1\|值2…`，时间建议 `YYYY-MM-DD` |
| 热力图 | `shape-heatmap` | `matrix` | `xLabels` / `yLabels` 为分类；`matrix` 每行对应一个 Y 分类，列值用 `\|` 或逗号分隔 |
| 矩形树图 | `shape-treemap` | `data` | 每行 `路径\|数值`，路径用 `/` 分隔层级，例如 `供暖/一次网\|260`；也支持 JSON 树 |
| 旭日图 | `shape-sunburst` | `data` | 与矩形树图共用层级格式 |
| 桑基图 | `shape-sankey` | `links` | 每行 `源\|目标\|数值`，节点由连线自动推导 |
| K 线图 | `shape-candlestick` | `data` | 每行 `日期,开盘,收盘,最低,最高`；默认红涨绿跌（`upColor` / `downColor` 可改） |

所有新增图表共用标题（`chartTitleFields`）、提示框（`chartTooltipFields`）、标签（`chartLabelFields`）与单位字段，标签可通过 `isShow` 单独关闭；数据解析位于 `src/plugins/chart/chartData.ts`，ECharts 选项生成位于 `src/plugins/chart/chartOptions.ts`，均有独立单测覆盖（`test/ChartWidgets.test.ts`）。
