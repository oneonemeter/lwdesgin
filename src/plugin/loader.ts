import { extractPluginFromModule } from "./definePlugin";
import { normalizeOrderValue, pluginManager } from "./manager";
import type {
  IPlugin,
  PluginManifest,
  PluginManifestEntry,
  PluginScanOptions,
} from "./types";
import { translate } from "/@/utils/translate";

interface LoadModuleOptions {
  /** 标记为内置组件 */
  builtin?: boolean;
}

interface LoadOneOptions extends LoadModuleOptions {
  /** 清单条目中的分组/排序覆盖 */
  entry?: PluginManifestEntry;
}

function applyEntryMeta(plugin: IPlugin, entry?: PluginManifestEntry) {
  if (!entry) return;
  if (entry.group) {
    plugin.info.group = entry.group;
  }
  const order = normalizeOrderValue(entry.order);
  if (order !== undefined) {
    plugin.info.order = order;
  }
  const groupOrder = normalizeOrderValue(entry.groupOrder);
  if (groupOrder !== undefined) {
    plugin.info.groupOrder = groupOrder;
  }
}

/**
 * 外部插件加载器：扫描清单、按 URL 动态 import、或消费 Vite glob 模块。
 */
export class PluginLoader {
  /**
   * 按扫描选项加载外部插件并注册到 PluginManager。
   */
  async scan(options: PluginScanOptions = {}): Promise<IPlugin[]> {
    const loaded: IPlugin[] = [];
    if (options.modules) {
      loaded.push(...this.loadFromModules(options.modules));
    }
    if (options.urls?.length) {
      loaded.push(...(await this.loadFromUrls(options.urls)));
    }
    if (options.baseUrl) {
      loaded.push(
        ...(await this.loadFromManifest(
          options.baseUrl,
          options.manifestFile ?? "manifest.json"
        ))
      );
    }
    return loaded;
  }

  /**
   * 消费 import.meta.glob 结果（eager 或函数）。
   */
  loadFromModules(
    modules: Record<string, unknown>,
    options: LoadModuleOptions = {}
  ): IPlugin[] {
    const result: IPlugin[] = [];
    Object.entries(modules).forEach(([key, mod]) => {
      const resolved = typeof mod === "function" ? null : mod;
      const plugin = extractPluginFromModule(resolved);
      if (plugin) {
        pluginManager.register(plugin, { builtin: options.builtin });
        result.push(plugin);
      } else {
        console.warn(translate("plugin.moduleInvalid", { key }));
      }
    });
    return result;
  }

  /**
   * 动态加载单个 ESM 脚本 URL。
   */
  private async loadOne(
    url: string,
    options: LoadOneOptions = {}
  ): Promise<IPlugin | null> {
    const before = pluginManager.list().length;
    let mod: unknown;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const code = await res.text();
      const blob = new Blob([code], { type: "text/javascript" });
      const objectUrl = URL.createObjectURL(blob);
      try {
        mod = await import(/* @vite-ignore */ objectUrl);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch (err) {
      console.warn(translate("plugin.loadFailed", { url }), err);
      return null;
    }

    const plugin = extractPluginFromModule(mod);
    if (!plugin) {
      // 脚本可能通过 LWDesign.definePlugin 自行注册，注册成功则不再报无效
      if (pluginManager.list().length === before) {
        console.warn(translate("plugin.urlInvalid", { url }));
      }
      return null;
    }
    applyEntryMeta(plugin, options.entry);
    pluginManager.register(plugin, { builtin: options.builtin });
    return plugin;
  }

  /**
   * 动态加载一组 ESM 脚本 URL。
   */
  async loadFromUrls(
    urls: string[],
    options: LoadModuleOptions = {}
  ): Promise<IPlugin[]> {
    const result: IPlugin[] = [];
    for (const url of urls) {
      const plugin = await this.loadOne(url, options);
      if (plugin) result.push(plugin);
    }
    return result;
  }

  /**
   * 读取 {baseUrl}/manifest.json 后逐个加载 file。
   * 顶层 groupOrder 作为全局分组顺序，条目里的 group/order/groupOrder 覆盖插件声明。
   */
  async loadFromManifest(baseUrl: string, manifestFile: string): Promise<IPlugin[]> {
    const normalized = baseUrl.replace(/\/$/, "");
    const manifestUrl = `${normalized}/${manifestFile}`;
    let manifest: PluginManifest;
    try {
      const res = await fetch(manifestUrl);
      if (!res.ok) {
        console.warn(translate("plugin.manifestNotFound", { manifestUrl }));
        return [];
      }
      manifest = (await res.json()) as PluginManifest;
    } catch (err) {
      console.warn(translate("plugin.manifestReadFailed"), err);
      return [];
    }

    if (Array.isArray(manifest.groupOrder)) {
      pluginManager.setGroupOrder(manifest.groupOrder);
    }

    const result: IPlugin[] = [];
    for (const entry of manifest.plugins ?? []) {
      const plugin = await this.loadOne(`${normalized}/${entry.file}`, {
        entry,
      });
      if (plugin) result.push(plugin);
    }
    return result;
  }
}

export const pluginLoader = new PluginLoader();
