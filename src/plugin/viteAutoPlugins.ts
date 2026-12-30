import path from "node:path";
import type { Plugin } from "vite";

export interface LwDesignAutoPluginsOptions {
  /**
   * 组件所在目录，支持多个；路径相对 Vite root。
   * 不填时默认扫描项目根目录下的 plugins 与 src/plugins。
   */
  folders?: string | string[];
  /** 扫描的文件扩展名，默认 tsx、ts、jsx、js */
  extensions?: string[];
}

let instanceSeed = 0;

function toPosix(value: string): string {
  return value.split(path.sep).join("/");
}

/**
 * 自动扫描组件目录并注册插件。
 *
 * `import.meta.glob` 必须由使用方的打包器展开，无法在运行时根据参数生成，
 * 因此由该 Vite 插件生成虚拟模块并注入到使用 `lwdesgin` 的应用模块中。
 */
export function lwDesignAutoPlugins(
  options: LwDesignAutoPluginsOptions = {}
): Plugin {
  const configuredFolders = options.folders
    ? Array.isArray(options.folders)
      ? options.folders
      : [options.folders]
    : [];
  const folders =
    configuredFolders.length > 0
      ? configuredFolders
      : ["plugins", "src/plugins"];
  const extensions = (options.extensions ?? ["tsx", "ts", "jsx", "js"]).map(
    (ext) => ext.replace(/^\./, "")
  );
  const instanceId = ++instanceSeed;
  const virtualId = `virtual:lwdesgin-auto-plugins:${instanceId}`;
  let resolvedVirtualId = "";
  let globPatterns: string[] = [];

  return {
    name: "lw-design-auto-plugins",
    enforce: "pre",
    configResolved(config) {
      resolvedVirtualId = path.resolve(
        config.root,
        `lwdesgin-auto-plugins-${instanceId}.virtual.js`
      );
      resolvedVirtualId = toPosix(resolvedVirtualId);
      globPatterns = folders.map((folder) => {
        const absolute = path.resolve(config.root, folder);
        const relative = toPosix(path.relative(config.root, absolute));
        const prefix = relative
          ? relative.startsWith(".")
            ? relative
            : `./${relative}`
          : ".";
        return `${prefix}/**/*.{${extensions.join(",")}}`;
      });
    },
    resolveId(id) {
      if (id === virtualId) {
        return resolvedVirtualId;
      }
    },
    load(id) {
      if (id !== resolvedVirtualId) {
        return;
      }
      return [
        `import { pluginLoader } from "lwdesgin";`,
        `pluginLoader.loadFromModules(import.meta.glob(${JSON.stringify(
          globPatterns
        )}, { eager: true }));`,
      ].join("\n");
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        if (html.includes(virtualId)) {
          return html;
        }
        return {
          html,
          tags: [
            {
              tag: "script",
              attrs: { type: "module" },
              children: `import ${JSON.stringify(virtualId)};`,
              injectTo: "head-prepend",
            },
          ],
        };
      },
    },
  };
}
