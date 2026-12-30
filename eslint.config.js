import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // 结构未定的对象请用 LooseObject / unknown，不要用 any。
      // 历史代码暂降为警告；剩余参数 (...args) 允许宽松类型。
      "@typescript-eslint/no-explicit-any": [
        "warn",
        { ignoreRestArgs: true },
      ],
      // 允许存在未使用的变量/参数（历史代码与预留接口较多）
      "@typescript-eslint/no-unused-vars": "off",
      // 历史代码大量使用短路表达式写法
      "@typescript-eslint/no-unused-expressions": [
        "error",
        {
          allowShortCircuit: true,
          allowTernary: true,
          allowTaggedTemplates: true,
        },
      ],
      // 历史组件大量直接操作 X6 节点/在 effect 中同步状态，沿用 React 18 写法；
      // 关闭 React Compiler 相关新增严格规则，保留 rules-of-hooks 与依赖检查。
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
      "react-hooks/use-memo": "off",
    },
  },
])
