/* eslint-disable react-refresh/only-export-components -- 上下文 Provider 与 Hook 需要同文件导出 */
import React, { createContext, useContext } from "react";
import type { AppConfig } from "/@/options/appOptions";
import type { PluginScanOptions } from "/@/plugin/types";

/**
 * 宿主注入的能力：持久化、预览与外部插件扫描。
 */
export interface DesignerHostConfig {
  onSave?: (config: AppConfig) => void | Promise<void>;
  onChange?: (config: AppConfig) => void;
  onPreview?: (config: AppConfig, pageIndex: number) => void;
  onBack?: () => void;
  pluginScan?: PluginScanOptions;
}

const DesignerHostContext = createContext<DesignerHostConfig>({});

export const DesignerHostProvider = DesignerHostContext.Provider;

export function useDesignerHost() {
  return useContext(DesignerHostContext);
}
