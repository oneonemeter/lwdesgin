import type { IPlugin, PluginCtor } from "./types";
import { translate } from "/@/utils/translate";


/**
 * 判断未知模块是否实现了插件接口。
 */
export function isPlugin(mod: unknown): mod is IPlugin {
  if (!mod || typeof mod !== "object") return false;
  const plugin = mod as IPlugin;
  return Boolean(
    plugin.info &&
      plugin.info.name &&
      plugin.realMetaData
  );
}

/**
 * 规范化插件实例：补齐 id、displayMetaData。
 */
export function normalizePlugin(plugin: IPlugin): IPlugin {
  const display = plugin.displayMetaData;
  const shape =
    plugin.realMetaData?.shape ||
    plugin.info.name;
  // 不能用 shape 当 id：三角形/多边形/菱形等都是 polygon，会互相覆盖
  plugin.info.group = plugin.info.group || translate("plugin.ungrouped");
  if (!plugin.info.id || plugin.info.id === String(shape)) {
    plugin.info.id = [plugin.info.group, plugin.info.name, shape]
      .filter(Boolean)
      .join(":") || `plugin:${shape}`;
  }
  // 兼容在插件对象顶层直接填写 order / groupOrder，统一收拢到 info
  const meta = plugin as IPlugin & {
    order?: unknown;
    groupOrder?: unknown;
  };
  if (
    typeof plugin.info.order !== "number" &&
    typeof meta.order === "number" &&
    Number.isFinite(meta.order)
  ) {
    plugin.info.order = meta.order;
  }
  if (
    typeof plugin.info.groupOrder !== "number" &&
    typeof meta.groupOrder === "number" &&
    Number.isFinite(meta.groupOrder)
  ) {
    plugin.info.groupOrder = meta.groupOrder;
  }
  plugin.displayMetaData = display;
  if (display?.data) {
    display.data.name = display.data.name || plugin.info.name;
    display.data.realMetaData = display.data.realMetaData || plugin.realMetaData;
  }
  return plugin;
}

function instantiate(input: IPlugin | PluginCtor): IPlugin {
  if (typeof input === "function") {
    return new input();
  }
  return input;
}

/**
 * 将类或对象规范化为 IPlugin。外部 JS 可通过 LWDesign.definePlugin 注册。
 */
export function definePlugin(input: IPlugin | PluginCtor): IPlugin {
  const plugin = normalizePlugin(instantiate(input));
  if (!isPlugin(plugin)) {
    throw new Error(translate("plugin.invalidInterface"));
  }
  return plugin;
}

export function extractPluginFromModule(mod: unknown): IPlugin | null {
  if (!mod) return null;
  if (isPlugin(mod)) return definePlugin(mod);
  if (typeof mod === "function") {
    try {
      return definePlugin(mod as PluginCtor);
    } catch {
      return null;
    }
  }
  const record = mod as Record<string, unknown>;
  const candidate =
    record.default || record.plugin || record.Plugin || Object.values(record)[0];
  if (!candidate) return null;
  try {
    return definePlugin(candidate as IPlugin | PluginCtor);
  } catch {
    return null;
  }
}
