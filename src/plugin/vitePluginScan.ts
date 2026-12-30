import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

export interface LwDesignPluginScanOptions {
  /** 要扫描的插件目录（通常放在 public 下以便运行时加载） */
  dir: string;
  /** 清单文件名 */
  manifestName?: string;
}

/**
 * 构建期扫描指定文件夹下的 JS 插件，生成 manifest.json。
 * 运行时 PluginLoader 会读取该清单并加载实现了 IPlugin 的模块。
 */
export function lwDesignPluginScan(options: LwDesignPluginScanOptions): Plugin {
  const dir = options.dir;
  const manifestName = options.manifestName ?? "manifest.json";

  const generate = () => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const files = fs
      .readdirSync(dir)
      .filter((file) => /\.(m?js)$/.test(file) && file !== manifestName);
    const plugins = files.map((file) => ({
      id: file.replace(/\.(m)?js$/, ""),
      file,
    }));
    const manifestPath = path.join(dir, manifestName);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ plugins, generatedAt: new Date().toISOString() }, null, 2),
      "utf8"
    );
  };

  return {
    name: "lw-design-plugin-scan",
    buildStart() {
      generate();
    },
    configureServer(server) {
      generate();
      const abs = path.resolve(dir);
      server.watcher.add(abs);
      server.watcher.on("all", (_event, file) => {
        if (!file) return;
        const normalized = path.resolve(file);
        if (
          normalized.startsWith(abs) &&
          !normalized.endsWith(manifestName)
        ) {
          generate();
        }
      });
    },
  };
}

export { lwDesignAutoPlugins } from "./viteAutoPlugins.ts";
export type { LwDesignAutoPluginsOptions } from "./viteAutoPlugins.ts";
