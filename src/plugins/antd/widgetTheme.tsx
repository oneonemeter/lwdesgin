import { ConfigProvider, theme as antdTheme } from "antd";
import type { ThemeConfig } from "antd";
import type { ReactNode } from "react";
import { useWidgetDark } from "./widgetRuntime";

export interface AntdWidgetProviderProps {
  children: ReactNode;
  fontSize?: number;
  colorText?: string;
  colorBgContainer?: string;
  /** 组件级 token 覆盖，例如 { Table: { headerBg: "transparent" } } */
  components?: ThemeConfig["components"];
}

/**
 * antd 画布组件统一主题壳：同步设计器/运行时暗色模式与字号、文字色、容器底色。
 * 颜色留空时不覆盖 token，沿用 antd 当前算法的默认值。
 */
export function AntdWidgetProvider({
  children,
  fontSize,
  colorText,
  colorBgContainer,
  components,
}: AntdWidgetProviderProps) {
  const dark = useWidgetDark();
  return (
    <ConfigProvider
      theme={{
        algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          ...(fontSize ? { fontSize } : {}),
          ...(colorText ? { colorText } : {}),
          ...(colorBgContainer ? { colorBgContainer } : {}),
        },
        components,
      }}
    >
      {children}
    </ConfigProvider>
  );
}
