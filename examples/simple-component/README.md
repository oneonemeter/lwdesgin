# 简易组件示例

在仓库根目录运行：

```bash
pnpm dev:example
```

然后访问 <http://localhost:5180>。

入口 `src/components/SimpleCard.tsx` 只描述了一件组件真正重要的事：

- `id`、`name`、`icon`
- 可选的 `fields`
- `render`

`displayMetaData`、`realMetaData`、X6 shape 注册和默认值补齐都由
`CommonComponentPlugin` 基类自动完成，因此开发者只需要提供图标，不需要重复写组件库缩略节点。

注册和显示分别由 `registered`、`visible` 两个字段控制，默认都为 `true`：
`registered = false` 表示完全不注册；`visible = false` 表示仍然注册 shape，
但不在组件库列表中显示。

如果需要定制，可以继承并覆写基类方法，例如：

```ts
protected buildDisplayMetaData(realMetaData: NodeMetadata) {
  const meta = super.buildDisplayMetaData(realMetaData);
  return { ...meta, width: 48, height: 48 };
}
```

本示例通过 `lwdesgin` 包名引入组件库；仓库内 Vite 配置把它映射到 `src/index.ts`，
发布后的项目中直接安装 `lwdesgin` 即可。

Vite 配置中的 `lwDesignAutoPlugins({ folders: ["./src/components"] })`
会自动发现并注册组件，`src/main.tsx` 不需要写 `import.meta.glob` 或调用
`pluginManager.register`，也不需要手写页面数据。
启动后组件会出现在“示例组件”分组中，拖入画布即可呈现并编辑属性。
