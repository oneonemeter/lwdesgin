# LW Design

轻量组态设计器，基于 React、TypeScript、Ant Design 与 AntV X6。
组件库、画布、属性面板、3D 舞台和运行时 Viewer 都从同一个组件协议出发。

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

组件栏的 4 个内置分组（`basic` 基础、`form` 表单、`chart` 图表、`3d` 三维）支持按分组整体隐藏，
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

各组件文件只保留 `id / name / icon / size / render` 等必要信息，不再重复手写
`displayMetaData`、`realMetaData` 和 shape 注册代码，同时共享注册与显示开关。
内置组件通过 `import.meta.glob` 自动扫描 `src/plugins/**/index.{ts,tsx}`，
新增组件文件不需要再维护手写注册清单；文件内通过 `registered` 和 `visible` 控制注册与显示。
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
