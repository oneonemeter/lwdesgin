# 属性系统（components/attrs）

本目录是组件库的属性基础层与属性面板适配层。所有内置组件（图表、表单、3D）现在都通过：

```text
组件 fields 定义 → 统一 AttributePanel 渲染 → X6 数据适配器直接读写 node.data.values
```

node.data.values 中直接保存纯值（默认值、标量、数组）或复杂字段的领域对象，**不再有 attrType / labelName / value 包装兼容层**。

## 分层

```text
components/attrs/
├── core/                   # 基础属性核心（无 X6 / ECharts / 业务字段依赖）
│   ├── types.ts            # 字段定义、纯值、渲染器契约（稳定公共 API）
│   ├── AttributeField.tsx  # 单个字段基础控件
│   ├── AttributePanel.tsx  # 按字段定义渲染完整面板
│   └── index.ts
├── schema/                 # 字段工厂 + 组件纯值创建/补齐
│   ├── factories.ts        # text/number/color/toggle/select/radio/legend/custom
│   ├── values.ts           # createComponentValues / ensureComponentValues
│   └── index.ts
├── editors/                # 复杂字段编辑器
│   ├── ArrTableAttrEditor.tsx
│   ├── ImageAttrEditor.tsx
│   ├── ImageListAttrEditor.tsx
│   ├── IndicatorLightAttrEditor.tsx
│   ├── LegendAttrEditor.tsx
│   ├── EditorRow.tsx
│   └── index.ts
├── x6/                     # X6 节点属性面板通用适配器
└── README.md
```

### 各层职责

| 层 | 负责 | 不负责 |
| --- | --- | --- |
| `core` | 字段类型、基础控件、纯值面板、自定义 renderer 注入 | X6 Cell、图表字段、具体业务数据 |
| `schema` | 字段工厂、schema 类型、默认纯值生成与补齐 | 具体组件有哪些字段 |
| `editors` | 图例、表格、图片、轮播图、指示灯等复杂字段 UI | 基础字段（由 core 提供） |
| `x6` | 把属性面板接到 X6 Cell，读写 node.data.values | 字段业务含义 |
| 各组件类 | 在自身的 `fields` 中声明属性；插件管理器按 shape 提供字段 | 面板渲染细节 |

## 基础属性核心 API

公共字段属性：

| 属性 | 说明 |
| --- | --- |
| `key` | 写入 values 的字段名 |
| `label` | 显示名称 |
| `type` | 控件类型 |
| `defaultValue` | 默认值（纯值或复杂领域对象） |
| `options` | select/radio 可选项 |
| `min` / `max` / `step` / `precision` | 数字限制 |
| `placeholder` / `maxLength` | 文本配置 |
| `readOnly` / `disabled` | 编辑限制 |
| `group` / `order` | 分组和排序 |
| `visibleWhen(values)` | 动态显示条件 |
| `renderer` | 自定义渲染器 key |
| `props` | 自定义编辑器的可选 UI 配置（不会写入节点数据） |

### 单独使用 AttributePanel

```tsx
import { useState } from "react";
import {
  AttributePanel,
  type AttributeFieldDefinition,
  type AttributeValues,
} from "lwdesgin";

const fields: AttributeFieldDefinition[] = [
  { key: "title", label: "标题", type: "textInput", defaultValue: "示例" },
  { key: "show", label: "显示", type: "switch", defaultValue: true },
];

export function Demo() {
  const [values, setValues] = useState<AttributeValues>({
    title: "示例",
    show: true,
  });

  return (
    <AttributePanel
      fields={fields}
      values={values}
      onChange={(_key, _value, nextValues) => setValues(nextValues)}
    />
  );
}
```

### 复杂字段

复杂字段通过 `renderers` 注入：

```tsx
<AttributePanel
  fields={fields}
  values={values}
  onChange={(_key, _value, next) => setValues(next)}
  renderers={{
    arrTable: ArrTableAttrEditor,
    lengend: LegendAttrEditor,
  }}
/>
```

内置复杂字段的 `defaultValue` 就是领域对象，例如：

```ts
// 图例
{ value: [0], lengendList: [{ name: "数据项1", color: "#386db3", dataKey: "lengendsData" }], saveDataArr: [[]] }

// 组合框选项
{ value: 1, defaultItem: { name: "空调1", underData: "1" }, valueArr: [...] }

// 指示灯
{ value: true, dataType: "boolean", currentPattern: "颜色", ... }
```

## 组件 fields 声明

所有内置组件的字段都写在各自组件文件中：

- 表单组件：`plugins/form/*/index.tsx`
- 图表组件：`plugins/chart/*/index.tsx`，公共字段复用 `plugins/chart/commonFields.ts`
- 3D 组件：`plugins/3d/viewport3d/index.tsx`（3D 视口）、`plugins/3d/chiller/index.tsx`（冷水机组）

设计器和属性面板不再维护集中 schema 表，而是通过
`PluginManager.getAttributeFieldsByShape(shape)` 读取插件自身的 `fields`。

新组件新增属性时：

1. 继承 `CommonComponentPlugin`，在组件类中定义 `fields`（可用 schema factories 或纯对象）；
2. 用 `pluginManager.register` 注册组件，基类会自动注册 shape、生成默认值；
3. 组件渲染时通过 `render({ values })` 直接读取纯值。

### 外部插件接口

```ts
interface IPlugin {
  /** 组件属性字段 */
  fields?: AttributeField[];
}
```

`PluginManager.getAttributeFieldsByShape(shape)` 会自动从插件的 `fields` 中读取字段，外部组件不需要修改设计器代码即可显示新属性面板。

## X6 数据存储

X6 节点直接保存纯值：

```ts
node.data.values = {
  title: "柱状图",
  titleColor: "#386db3",
  autoRotate: true,
  lengendsData: { value: [0], lengendList: [...], saveDataArr: [[]] },
};
```

`X6AttributePanel` 的写入规则：

- 标量直接用 `cell.setData({ values: { [key]: value } })`；
- 复杂对象/数组通过完整 `cell.replaceData` 写入，避免 X6 默认深度合并造成数组删除残留；
- 组件移动、节点尺寸变化无需属性面板参与。

## 清理记录

旧的 `components/attrs/common/`、图表专用面板等文件已经移除。当前版本已不再依赖它们。
剩余可清理代码见 [DELETABLE_CODE.md](../../../DELETABLE_CODE.md)。
