import { pluginManager } from "/@/plugin/manager";
import type { ComponentRuntimeSpec } from "./types";

/**
 * 根据 X6 shape 名解析插件声明的运行时能力。
 * 第三方插件只要在插件实例上设置 runtime 字段即可获得绑定/双向绑定能力。
 */
export function resolveComponentRuntimeSpec(
  shape?: string
): ComponentRuntimeSpec | undefined {
  if (!shape) return undefined;
  for (const plugin of pluginManager.list()) {
    const meta = plugin.realMetaData;
    const pluginShape = typeof meta?.shape === "string" ? meta.shape : undefined;
    if (pluginShape !== shape) continue;
    const spec = (plugin as IPluginWithRuntime).runtime;
    if (spec) return spec;
  }
  return undefined;
}

interface IPluginWithRuntime {
  runtime?: ComponentRuntimeSpec;
}
