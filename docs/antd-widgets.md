# Ant Design 组件接入方案（第一批）

范围：数据表格 `DataTable`、滑动条 `Slider`、日期选择 `DatePicker`（单日期 / 范围）、警告提示 `Alert`。
依据现有插件规范：`CommonComponentPlugin`（`src/plugin/CommonComponentPlugin.ts`）+ 字段工厂（`src/components/attrs/schema`）+ 运行时声明（`src/runtime/types.ts` 的 `ComponentRuntimeSpec`）。
插件目录由 `import.meta.glob` 自动扫描，新增文件夹即自动注册，无需改注册清单。

## 0. 通用约定

### 0.1 目录与命名

| 组件 | 目录 | id | 分组 | 图标 |
| --- | --- | --- | --- | --- |
| 数据表格 | `src/plugins/screen/dataTable/` | `shape-screen-data-table` | `translate("plugins.screen")` | `dataTable.svg` |
| 警告提示 | `src/plugins/screen/alert/` | `shape-screen-alert` | `translate("plugins.screen")` | `alert.svg` |
| 滑动条 | `src/plugins/form/slider/` | `shape-slider` | `translate("plugins.form")` | `slider.svg` |
| 日期选择 | `src/plugins/form/datePicker/` | `shape-date-picker` | `translate("plugins.form")` | `datePicker.svg` |

- `id` 沿用现有习惯：大屏组件 `shape-screen-*`，表单组件 `shape-*`。
- 图标按大屏组 50×50、黑色 2px 圆角描边的风格新绘。
- 四个组件均 `ports = null`（不提供连线桩，与 `screen/*`、`form/switch` 一致）。
- 每个组件只依赖字段工厂与 `screen/shared.ts` 的 token，不引入额外第三方依赖。

### 0.2 新增公共封装 `src/plugins/antd/widgetTheme.tsx` / `widgetRuntime.ts`

X6 react-shape 默认对每个节点执行 `createRoot(container)`（未启用 `PortalProvider`），节点内的 React 树 **不会继承** 设计器 / Viewer 根部的 `ConfigProvider`，暗色主题下 antd 组件会仍是亮色。因此 antd 类组件统一包一层：

```tsx
import { ConfigProvider, theme as antdTheme } from "antd";
import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import {
  getDesignerTheme,
  subscribeDesignerTheme,
} from "/@/components/editor/graph/designerTheme";
import {
  getActiveRuntimeStore,
  subscribeActiveRuntimeStore,
} from "/@/runtime/activeStore";
import { isRuntimeMode } from "/@/utils/runtimeMode";

/** 运行态默认深色（Viewer 仅 theme === "light" 时用亮色主题），设计态跟随 data-lw-theme */
export function useWidgetDark(): boolean {
  const designer = useSyncExternalStore(
    subscribeDesignerTheme,
    getDesignerTheme,
    getDesignerTheme
  );
  const runtimeTheme = useSyncExternalStore(
    subscribeActiveRuntimeStore,
    () => getActiveRuntimeStore()?.getPageRuntime().theme ?? "dark",
    () => "dark"
  );
  return isRuntimeMode() ? runtimeTheme !== "light" : designer === "dark";
}

/** 设计态禁用组件交互，保证拖拽、框选交给 X6；运行态恢复 */
export function interactionStyle(): CSSProperties {
  return isRuntimeMode()
    ? { pointerEvents: "auto" }
    : { pointerEvents: "none", userSelect: "none" };
}

export interface AntdWidgetProviderProps {
  children: ReactNode;
  fontSize?: number;
  colorText?: string;
  colorBgContainer?: string;
}

export function AntdWidgetProvider({
  children,
  fontSize,
  colorText,
  colorBgContainer,
}: AntdWidgetProviderProps) {
  const dark = useWidgetDark();
  return (
    <ConfigProvider
      theme={{
        algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          ...(fontSize ? { fontSize } : {}),
          ...(colorText ? { colorText } : {}),
          ...(colorBgContainer ? { colorBgContainer } : {}),
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
}
```

> 实现时拆为两个文件：`widgetRuntime.ts` 导出 `useWidgetDark` 与 `interactionStyle`，`widgetTheme.tsx` 只导出 `AntdWidgetProvider` 组件（满足 react-refresh 仅导出组件的 lint 规则）。

渲染结构统一为：

```tsx
<div style={{ width: "100%", height: "100%" }}>
  <AntdWidgetProvider fontSize={fontSize} colorText={textColor}>
    <div style={{ width: "100%", height: "100%", ...interactionStyle() }}>
      {/* antd 组件 */}
    </div>
  </AntdWidgetProvider>
</div>
```

### 0.3 双向绑定机制（无需新增运行时逻辑）

`Viewer` 已监听 `node:change:data` → `store.handleNodeDataChange(node)`：
组件内部通过 `node.setData({ values: ... })` 改值后，若节点配置了 `value` 目标的 `mode: "twoWay"` 绑定，会自动把 `spec.valuePath` 处的值写回变量，并触发节点 `change` 事件。因此四个组件只需声明 `valuePath`，交互回调里 `node.setData` 即可。

### 0.4 字段工厂约定

全部使用 `text / textArea / number / toggle / select / color`，条件字段用 `when()`，与现有 `screen/*` 写法保持一致；每个字段的标签都走 `translate()`，不写死中文。

## 1. 数据表格 DataTable（screen 分组）

定位：唯一的表格组件。标准模式使用 antd `Table`（列宽/对齐、分页、边框、尺寸）；开启 `autoScroll` 后切换为轻量滚动渲染，运行态对超出容器的行做无缝轮播。原「滚动表格」已合并进本组件并删除。数据来自 `rows` 字段，运行时可整体绑定数组变量。

```ts
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  number,
  select,
  text,
  textArea,
  toggle,
  when,
} from "/@/components/attrs/schema";
import dataTableIcon from "./dataTable.svg";

class ScreenDataTable extends CommonComponentPlugin {
  id = "shape-screen-data-table";
  name = translate("screen.dataTable");
  group = translate("plugins.screen");
  icon = dataTableIcon;
  size = { width: 520, height: 260 };
  ports = null;
  runtime = { valuePath: ["rows"], valueType: "any" as const };
  fields = [
    textArea(
      "columns",
      translate("screen.dataTable.columns"),
      translate("screen.dataTable.defaultColumns"),
      { description: translate("screen.dataTable.columnsDesc") }
    ),
    textArea(
      "rows",
      translate("screen.table.rows"),
      translate("screen.dataTable.defaultRows"),
      { description: translate("screen.table.rowsDesc") }
    ),
    toggle("showHeader", translate("screen.field.showHeader"), true),
    toggle("autoScroll", translate("screen.table.autoScroll"), false),
    number("speed", translate("screen.field.speed"), 30, {
      min: 5,
      max: 300,
      visibleWhen: when((v) => v.autoScroll === true),
    }),
    number("rowHeight", translate("screen.table.rowHeight"), 32, {
      min: 18,
      max: 100,
      visibleWhen: when((v) => v.autoScroll === true),
    }),
    toggle("stripe", translate("screen.table.stripe"), true),
    toggle("bordered", translate("screen.dataTable.bordered"), false, {
      visibleWhen: when((v) => v.autoScroll !== true),
    }),
    toggle("pagination", translate("screen.dataTable.pagination"), false, {
      visibleWhen: when((v) => v.autoScroll !== true),
    }),
    number("pageSize", translate("screen.dataTable.pageSize"), 6, {
      min: 1,
      max: 50,
      step: 1,
      visibleWhen: when(
        (v) => v.autoScroll !== true && v.pagination === true
      ),
    }),
    select(
      "size",
      translate("screen.field.size"),
      "middle",
      [
        { value: "small", labelKey: "screen.field.size.small" },
        { value: "middle", labelKey: "screen.field.size.middle" },
        { value: "large", labelKey: "screen.field.size.large" },
      ],
      { visibleWhen: when((v) => v.autoScroll !== true) }
    ),
    number("fontSize", translate("screen.field.fontSize"), 14, {
      min: 10,
      max: 32,
      step: 1,
    }),
    color("color", translate("screen.field.color"), ""),
    color("headerColor", translate("screen.table.headerColor"), ""),
    text("emptyText", translate("screen.table.emptyText"), translate("screen.table.empty"), {
      maxLength: 30,
    }),
  ];
}

export { ScreenDataTable };
export default ScreenDataTable;
```

属性面板字段说明：

| 字段 | 类型 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `columns` | textArea | `设备\|name\n状态\|status\n数值\|value` | 每行一列：`标题\|字段\|宽度\|对齐`，字段为行对象属性名，宽度与对齐可省略 |
| `rows` | textArea | `1#循环泵\|运行\|65`<br>`2#循环泵\|停止\|0`<br>`补水泵\|运行\|42` | `\|` 分隔文本行（按列顺序映射）；也支持 JSON 对象数组（按 `dataIndex` 取值） |
| `showHeader` | toggle | `true` | 显示表头 |
| `autoScroll` | toggle | `false` | 滚动模式：开启后改用轻量渲染，运行态无缝轮播，隐藏分页/边框/尺寸字段 |
| `speed` | number | `30` | 滚动速度（px/s），仅 `autoScroll=true` 时显示 |
| `rowHeight` | number | `32` | 行高（px），仅 `autoScroll=true` 时显示 |
| `stripe` | toggle | `true` | 斑马纹 |
| `bordered` | toggle | `false` | 网格线（映射 antd `bordered`，仅标准模式） |
| `pagination` | toggle | `false` | 分页（仅标准模式） |
| `pageSize` | number | `6` | 仅标准模式且 `pagination=true` 时显示 |
| `size` | select | `middle` | antd 表格密度（仅标准模式） |
| `fontSize` | number | `14` | 通过 `ConfigProvider` token 生效 |
| `color` / `headerColor` | color | `""` | 留空走 `--lw-screen-text` / accent，与其它大屏组件一致 |
| `emptyText` | text | `暂无数据` | 空态文案 |

渲染要点：

- `columns` 统一解析为 `{ title, dataIndex, width?, align? }`；`rows` 归一化为按 `dataIndex` 取值的记录数组。两种模式共用同一套解析结果。
- 标准模式：`columns` 映射为 antd `ColumnsType`；设计态整块 `pointerEvents: none`，避免抢走 X6 拖拽；`pagination` 关闭时用 `pagination={false}`，开启时传 `{ pageSize, showSizeChanger: false, hideOnSinglePage: false }`。
- 滚动模式（`autoScroll`）：`scrollView.tsx` 用 flex 渲染表头与行，列宽取 `width`、对齐取 `align`（缺省首列左对齐、其余居中）；仅在运行态且行数大于 1 时按 `rows.length * rowHeight / speed` 计算时长做 `translateY(-50%)` 无缝循环，设计态静态展示便于编辑。
- 运行态绑定：`rows` 对应变量（`valueType: "any"`，可为对象数组、二维数组或文本行）；表格本身只读，不写回变量。

## 2. 警告提示 Alert（screen 分组）

定位：整条告警横幅，与 `statusTag`（状态点）互补；运行时可绑定 `message` 动态告警文本。

```ts
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  number,
  select,
  text,
  textArea,
  toggle,
} from "/@/components/attrs/schema";
import alertIcon from "./alert.svg";

class ScreenAlert extends CommonComponentPlugin {
  id = "shape-screen-alert";
  name = translate("screen.alert");
  group = translate("plugins.screen");
  icon = alertIcon;
  size = { width: 420, height: 56 };
  ports = null;
  runtime = { valuePath: ["message"], valueType: "string" as const };
  fields = [
    select("tone", translate("screen.field.tone"), "info", [
      { value: "info", labelKey: "screen.tone.info" },
      { value: "ok", labelKey: "screen.tone.ok" },
      { value: "warn", labelKey: "screen.tone.warn" },
      { value: "danger", labelKey: "screen.tone.danger" },
    ]),
    text("message", translate("screen.field.message"), translate("screen.alert.defaultMessage"), {
      maxLength: 60,
    }),
    textArea("description", translate("screen.field.description"), "", {
      maxLength: 200,
    }),
    toggle("showIcon", translate("screen.alert.showIcon"), true),
    toggle("border", translate("screen.field.border"), true),
    number("fontSize", translate("screen.field.fontSize"), 14, {
      min: 12,
      max: 32,
      step: 1,
    }),
  ];
}

export { ScreenAlert };
export default ScreenAlert;
```

属性面板字段说明：

| 字段 | 类型 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `tone` | select | `info` | 复用 `screen.tone.*` 文案；映射 antd `type`：`info→info`、`ok→success`、`warn→warning`、`danger→error` |
| `message` | text | `告警提示` | 标题，可绑定变量 |
| `description` | textArea | `""` | 描述文本，空则不渲染（antd 两行模式） |
| `showIcon` | toggle | `true` | 显示图标 |
| `border` | toggle | `true` | 关闭时 `style.border = "none"` |
| `fontSize` | number | `14` | 通过 `ConfigProvider` token 生效 |

渲染要点：

- `type` 由 `tone` 映射，不直接暴露 antd 的 `error/warning/...` 枚举，保持与 `statusTag` 同一套语义色。
- 节点高度固定，外层 `height: 100%; overflow: hidden`，单行默认 `size.height = 56`，加描述时提示用户拉高节点。
- `banner`、`closable` 第一版不开放；关闭属于运行态状态变更，后续需要时再加 `closed` 字段并把 `closable` 的 `onClose` 写回 `values.closed`。

## 3. 滑动条 Slider（form 分组）

定位：组态里的可调参数控件（阀门开度、温度设定、出力百分比），运行态拖动即通过双向绑定写回变量。

```ts
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  number,
  text,
  toggle,
} from "/@/components/attrs/schema";
import sliderIcon from "./slider.svg";

class Slider extends CommonComponentPlugin {
  id = "shape-slider";
  name = translate("form.slider");
  group = translate("plugins.form");
  icon = sliderIcon;
  size = { width: 220, height: 32 };
  ports = null;
  runtime = {
    valuePath: ["value"],
    valueType: "number" as const,
    events: ["change"] as ("change")[],
  };
  fields = [
    number("value", translate("screen.field.value"), 30),
    number("min", translate("screen.field.min"), 0),
    number("max", translate("screen.field.max"), 100),
    number("step", translate("screen.field.step"), 1, { min: 0.01, step: 0.1 }),
    number("precision", translate("screen.field.precision"), 0, {
      min: 0,
      max: 4,
      step: 1,
    }),
    text("unit", translate("screen.field.unit"), "", { maxLength: 8 }),
    toggle("showValue", translate("form.slider.showValue"), true),
    toggle("showTooltip", translate("form.slider.tooltip"), true),
    color("activeColor", translate("form.slider.activeColor"), ""),
    color("trackColor", translate("form.slider.trackColor"), ""),
    color("color", translate("form.slider.valueColor"), ""),
  ];
}

export { Slider };
export default Slider;
```

属性面板字段说明：

| 字段 | 类型 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `value` | number | `30` | 当前值，主值字段 |
| `min` / `max` | number | `0` / `100` | 取值区间 |
| `step` | number | `1` | 步长，允许小数 |
| `precision` | number | `0` | 数值展示小数位 |
| `unit` | text | `""` | 单位后缀 |
| `showValue` | toggle | `true` | 右侧显示当前值 |
| `showTooltip` | toggle | `true` | 拖动时气泡提示 |
| `activeColor` | color | `""` | 滑轨已选部分/滑块颜色，空走 `--lw-screen-accent` |
| `trackColor` | color | `""` | 轨道底色，空走 `--lw-screen-track` |
| `color` | color | `""` | 数值文字颜色，空走 `--lw-screen-text` |

渲染要点：

- `onChange={(next) => node.setData({ values: { value: next } })}`；到达上限时写 `max`，不越界。
- 设计态用 `interactionStyle()` 禁用拖动；需要改值在设计器右侧属性面板改 `value`。
- 运行态 `slider` 的 antd token 覆盖：`trackBg`、`trackBg` 用 `trackColor`，`handleColor`、`dotActiveBorderColor` 用 `activeColor`；`tooltip={{ open: showTooltip ? undefined : false }}`。
- 布局：`display:flex; align-items:center; gap:8px`，滑块区域 `flex:1; min-width:0`，数值 `fontVariantNumeric: tabular-nums`，避免拖动时抖动。

## 4. 日期选择 DatePicker（Range）（form 分组）

定位：大屏查询类控件的日期/时间范围筛选，配合运行时 `sources` 查询参数或 `callSource` 动作使用。

```ts
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  select,
  text,
  toggle,
  when,
} from "/@/components/attrs/schema";
import datePickerIcon from "./datePicker.svg";

class DatePicker extends CommonComponentPlugin {
  id = "shape-date-picker";
  name = translate("form.datePicker");
  group = translate("plugins.form");
  icon = datePickerIcon;
  size = { width: 260, height: 36 };
  ports = null;
  runtime = {
    valuePath: ["value"],
    valueType: "any" as const,
    events: ["change"] as ("change")[],
  };
  fields = [
    toggle("range", translate("form.datePicker.range"), true),
    toggle("showTime", translate("form.datePicker.showTime"), false),
    text("placeholder", translate("form.datePicker.placeholder"), translate("form.datePicker.defaultPlaceholder"), {
      maxLength: 20,
      visibleWhen: when((v) => v.range !== true),
    }),
    text("startPlaceholder", translate("form.datePicker.startPlaceholder"), translate("form.datePicker.defaultStartPlaceholder"), {
      maxLength: 20,
      visibleWhen: when((v) => v.range === true),
    }),
    text("endPlaceholder", translate("form.datePicker.endPlaceholder"), translate("form.datePicker.defaultEndPlaceholder"), {
      maxLength: 20,
      visibleWhen: when((v) => v.range === true),
    }),
    text("value", translate("form.datePicker.value"), "", {
      maxLength: 20,
      placeholder: "2026-12-31",
      visibleWhen: when((v) => v.range !== true),
    }),
    text("start", translate("form.datePicker.start"), "", {
      maxLength: 20,
      placeholder: "2026-12-01",
      visibleWhen: when((v) => v.range === true),
    }),
    text("end", translate("form.datePicker.end"), "", {
      maxLength: 20,
      placeholder: "2026-12-31",
      visibleWhen: when((v) => v.range === true),
    }),
    select("size", translate("screen.field.size"), "large", [
      { value: "small", labelKey: "screen.field.size.small" },
      { value: "middle", labelKey: "screen.field.size.middle" },
      { value: "large", labelKey: "screen.field.size.large" },
    ]),
    select("variant", translate("form.datePicker.variant"), "outlined", [
      { value: "outlined", labelKey: "form.datePicker.variant.outlined" },
      { value: "borderless", labelKey: "form.datePicker.variant.borderless" },
      { value: "filled", labelKey: "form.datePicker.variant.filled" },
    ]),
    toggle("allowClear", translate("form.datePicker.allowClear"), true),
    color("color", translate("screen.field.color"), ""),
    color("background", translate("form.datePicker.background"), ""),
  ];
}

export { DatePicker };
export default DatePicker;
```

属性面板字段说明：

| 字段 | 类型 | 默认值 | 用途 |
| --- | --- | --- | --- |
| `range` | toggle | `true` | 开启用 `RangePicker`，关闭用单个 `DatePicker` |
| `showTime` | toggle | `false` | 开启后可选时分秒；格式固定 `YYYY-MM-DD` / `YYYY-MM-DD HH:mm:ss` |
| `placeholder` | text | `选择日期` | 单日期占位 |
| `startPlaceholder` / `endPlaceholder` | text | `开始日期` / `结束日期` | 范围占位 |
| `value` | text | `""` | 单日期默认值；运行时由绑定值覆盖 |
| `start` / `end` | text | `""` | 范围默认值；运行时由绑定值覆盖 |
| `size` | select | `large` | 大屏默认大号 |
| `variant` | select | `outlined` | 描边 / 无边框 / 填充 |
| `allowClear` | toggle | `true` | 允许清除 |
| `color` / `background` | color | `""` | 留空跟随主题 |

值模型与运行时绑定（重点）：

- 单日期：`values.value` 为字符串，如 `"2026-12-31"` 或 `"2026-12-31 23:59:59"`。
- 范围：`values.value` 为二元字符串数组 `["2026-12-01", "2026-12-31"]`；设计期默认值用 `start` / `end` 两个字段表达，渲染时优先使用 `values.value`（有绑定或用户已选择时），否则回退到 `[start, end]`。
- 交互回写：`onChange` 同时写 `value`（及范围的 `start` / `end`），保证属性面板与运行态同步；清空时写 `""`（单日期）或 `["", ""]`（范围）。
- 表达式引擎支持数组字面量与下标（`src/runtime/expression.ts`），因此绑定示例可用：
  - 范围：`value ← [query.start, query.end]` 或双向绑定变量 `dateRange`，下游用 `dateRange[0]` / `dateRange[1]`；
  - 单日期：`value ← query.date`；
  - 双向写回要求绑定的表达式是简单变量 key（运行时限制），范围双向变量类型用 `any`。
- antd `DatePicker` / `RangePicker` 需要 dayjs 值：解析失败时按 `undefined` 处理（显示占位文本），不抛错。

## 5. 新增语言包键

中文（`src/locale/lang/zh-cn.ts`）与英文（`src/locale/lang/en.ts`）成对追加：

| 键 | 中文 | 英文 |
| --- | --- | --- |
| `screen.field.min` | 最小值 | Min |
| `screen.field.step` | 步长 | Step |
| `screen.field.size` | 尺寸 | Size |
| `screen.field.size.small` | 紧凑 | Small |
| `screen.field.size.middle` | 默认 | Middle |
| `screen.field.size.large` | 大号 | Large |
| `screen.field.description` | 描述 | Description |
| `screen.field.message` | 提示内容 | Message |
| `screen.dataTable` | 数据表格 | Data Table |
| `screen.dataTable.columns` | 列定义 | Columns |
| `screen.dataTable.columnsDesc` | 每行一列：标题\|字段\|宽度\|对齐；字段为行数据属性名 | One column per line: title\|key\|width\|align |
| `screen.dataTable.defaultColumns` | `设备\|name\n状态\|status\n数值\|value` | 同左 |
| `screen.dataTable.defaultRows` | `1#循环泵\|运行\|65\n2#循环泵\|停止\|0\n补水泵\|运行\|42` | `Circulation pump 1\|Running\|65\nCirculation pump 2\|Stopped\|0\nMake-up pump\|Running\|42` |
| `screen.dataTable.bordered` | 显示网格线 | Bordered |
| `screen.dataTable.pagination` | 显示分页 | Pagination |
| `screen.dataTable.pageSize` | 每页行数 | Page size |
| `screen.table.emptyText` | 空数据文案 | Empty text |
| `screen.alert` | 警告提示 | Alert |
| `screen.alert.defaultMessage` | 告警提示 | Alert message |
| `screen.alert.showIcon` | 显示图标 | Show icon |
| `form.slider` | 滑动条 | Slider |
| `form.slider.showValue` | 显示当前值 | Show value |
| `form.slider.tooltip` | 拖动提示 | Tooltip |
| `form.slider.activeColor` | 滑块颜色 | Active color |
| `form.slider.trackColor` | 轨道颜色 | Track color |
| `form.slider.valueColor` | 数值颜色 | Value color |
| `form.datePicker` | 日期选择 | Date Picker |
| `form.datePicker.range` | 范围选择 | Range |
| `form.datePicker.showTime` | 选择时间 | Show time |
| `form.datePicker.placeholder` | 占位文本 | Placeholder |
| `form.datePicker.defaultPlaceholder` | 选择日期 | Select date |
| `form.datePicker.startPlaceholder` | 开始占位 | Start placeholder |
| `form.datePicker.endPlaceholder` | 结束占位 | End placeholder |
| `form.datePicker.defaultStartPlaceholder` | 开始日期 | Start date |
| `form.datePicker.defaultEndPlaceholder` | 结束日期 | End date |
| `form.datePicker.value` | 默认日期 | Value |
| `form.datePicker.start` | 默认开始日期 | Default start |
| `form.datePicker.end` | 默认结束日期 | Default end |
| `form.datePicker.variant` | 外观 | Variant |
| `form.datePicker.variant.outlined` | 描边 | Outlined |
| `form.datePicker.variant.borderless` | 无边框 | Borderless |
| `form.datePicker.variant.filled` | 填充 | Filled |
| `form.datePicker.allowClear` | 允许清除 | Allow clear |
| `form.datePicker.background` | 背景颜色 | Background |

> 原 `scrollTable` 独有的 `screen.scrollTable`、`screen.table.columns` / `columnsDesc` / `defaultColumns` 键已随组件合并删除；表格与滚动字段复用 `screen.table.autoScroll` / `rowHeight` / `rows` / `stripe` / `headerColor` / `empty` 以及 `screen.dataTable.*`。

## 6. 实施顺序与验收

1. `antd/widgetTheme.tsx` + `antd/widgetRuntime.ts`（主题上下文 + 设计态交互禁用）。
2. `screen/alert` → `form/slider`（结构最简单，先验证主题与双向绑定链路）。
3. `screen/dataTable`（列解析、分页、样式 token 覆盖；合并原 `scrollTable` 的 `autoScroll/speed/rowHeight` 滚动模式）。
4. `form/datePicker`（单日期 / 范围 / 时间三种状态与回写）。
5. 语言包、图标（4 个 svg）、测试 `test/AntdWidgets.test.ts`：
   - 四个插件的 `fields` 默认值、`runtime.valuePath` 与分组；
   - 表格 `columns` / `rows` 解析（对象数组、`|` 文本两种输入）；
   - 日期值格式化与回退（bound value、`start/end`、空值）；
   - 滑块写回时的边界限制。
6. 校验：`npx tsc --noEmit -p tsconfig.app.json`、`npx eslint src test`、`npx vitest run`；无头浏览器验证设计器暗/亮、拖入四组件、运行态绑定联动与日期面板主题。

## 7. 已知边界

- `Alert` 的 `description` 暂不支持独立绑定，仅 `message` 可绑定；需要时后续再扩展 `RuntimeBinding` 的多值路径。
- `DataTable` 第一版只读，行点击 / 选中写回变量（`selectedRow`）放到后续；标准模式与滚动模式渲染路径不同（antd Table / 轻量 flex），样式密度略有差异。
- 日期范围双向绑定变量为数组，下游取值需用下标表达式；如希望变量拆成 `start` / `end` 两个变量，需要扩展组件为双值绑定，当前运行时只支持单一 `valuePath`。
- antd 弹层（日期面板、下拉）挂载到 `document.body`，设计态被 `pointerEvents: none` 禁用不会弹出；运行态在 Viewer 中弹层 z-index 若被画布遮挡，需要统一调整 `zIndexPopup` token。
