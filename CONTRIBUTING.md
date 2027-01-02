# 贡献指南

感谢你愿意为 LWDesgin 贡献代码、文档或示例！

## 许可证

本项目采用 [Apache License 2.0](./LICENSE) 开源。你在向本项目提交贡献时，即表示你同意该贡献以 Apache License 2.0 授权。

## 贡献流程

1. Fork 本仓库并从 `main` 创建分支；
2. 在本地完成修改并补充测试或文档；
3. 本地运行检查：

   ```bash
   pnpm test
   pnpm lint
   npx tsc --noEmit -p tsconfig.app.json
   ```

4. 确保每个提交都带有 DCO 签署（见下文），然后提交 Pull Request；
5. 在 PR 描述中说明改动目的、影响范围与验证方式。

## DCO 签署（必须）

本项目使用 [Developer Certificate of Origin 1.1](https://developercertificate.org/)（DCO）确认贡献者有权按项目许可证提交代码，不要求单独签署 CLA。

每个提交都必须包含与提交作者邮箱匹配的 `Signed-off-by` 行。使用 Git 提交时加上 `-s` 参数即可自动追加：

```bash
git commit -s -m "feat: add something"
```

提交信息末尾会出现：

```text
Signed-off-by: Your Name <your-email@example.com>
```

也可以开启全局自动签署：

```bash
git config --global format.signoff true
```

注意事项：

- `Signed-off-by` 中的姓名、邮箱需与提交作者的 `user.name` / `user.email` 一致；
- 如果 PR 中某个提交漏签，使用 `git commit --amend -s` 修复（多个提交可用 `git rebase --signoff`）；
- 如果代表雇主或其他组织贡献代码，请先确认你已获得提交该代码的授权；
- PR 会通过 `.github/workflows/dco.yml` 自动检查所有提交的签署情况；
- 本地可用同一脚本检查：

  ```bash
  node scripts/check-dco.mjs
  ```

  在 CI 之外运行时可指定范围，例如 `DCO_RANGE=HEAD~3..HEAD node scripts/check-dco.mjs`。

## 代码规范

- 代码注释、属性文案等遵循现有国际化约定：界面中不要硬编码中文，文案放到 `src/locale/lang/zh-cn.ts` 与 `en.ts`，通过 `translate` 读取；
- 组件属性面板字段声明在插件中，不要直接修改设计器核心；
- 新增的纯函数逻辑尽量补充对应单元测试（`test/*.test.ts`）；
- 文档与代码保持一致：修改插件行为时同步更新相关 `README.md`。

## 发布流程（维护者）

npm 包 `lwdesgin` 由 GitHub Actions 自动发布（`.github/workflows/publish-npm.yml`）：

1. 修改 `package.json` 的 `version` 并提交；
2. 推送匹配的版本标签，例如 `v0.2.1`：

   ```bash
   git tag v0.2.1
   git push origin v0.2.1
   ```

3. 工作流会校验标签与 `package.json` 版本一致，依次执行测试、构建并执行 `npm publish --access public --provenance`。

说明：

- 仓库需配置 Actions Secret `NPM_TOKEN`（npm granular access token，具备 Publish 权限）；若改为在 npmjs.com 配置 Trusted Publisher，则可省略该 Secret；
- 也可以在 Actions 页面手动触发该工作流，默认只做 `--dry-run` 预演。

## 提交信息

提交信息建议遵循 Conventional Commits：

```text
feat: 新功能
fix: Bug 修复
docs: 文档更新
test: 测试补充
refactor: 重构
chore: 构建或工具调整
```
