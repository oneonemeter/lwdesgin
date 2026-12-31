import { useEffect, useMemo, useState } from "react";
import { Button, ConfigProvider, theme as antdTheme } from "antd";
import {
  ArrowLeftOutlined,
  MoonOutlined,
  SunOutlined,
  TranslationOutlined,
} from "@ant-design/icons";
import Viewer from "/@/components/viewer";
import StencilEx, { reloadBuiltinPlugins } from "/@/plugins/index";
import locale from "/@/locale";
import { translate } from "/@/utils/translate";
import { buildScreenDemoConfig, type DemoLang, type DemoTheme } from "./config";

interface ScreenDemoProps {
  /** 返回设计器（playground 中提供） */
  onBack?: () => void;
}

/**
 * 示例大屏：用现有内置组件复刻深色监控大屏风格，
 * 支持暗 / 亮主题与中 / 英文切换，运行时由 simulate 数据源驱动。
 */
export default function ScreenDemo({ onBack }: ScreenDemoProps) {
  const [demoTheme, setDemoTheme] = useState<DemoTheme>("dark");
  const [lang, setLang] = useState<DemoLang>(() =>
    locale.intl().getLang() === "en" ? "en" : "zh-CN"
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    StencilEx.registerShapes().then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const appConfig = useMemo(
    () => (ready ? buildScreenDemoConfig(demoTheme, lang) : null),
    [ready, demoTheme, lang]
  );

  const toggleTheme = () => {
    setDemoTheme((previous) => (previous === "dark" ? "light" : "dark"));
  };

  const toggleLang = () => {
    const next: DemoLang = lang === "en" ? "zh-CN" : "en";
    locale.intl().use(next);
    reloadBuiltinPlugins();
    setLang(next);
  };

  return (
    <ConfigProvider
      locale={locale.intl().getAntdLocale()}
      theme={{
        algorithm:
          demoTheme === "dark"
            ? antdTheme.darkAlgorithm
            : antdTheme.defaultAlgorithm,
      }}
    >
      {appConfig ? (
        <>
          <Viewer
            appConfig={appConfig}
            pageIndex={0}
            runtime
            containerId="screen-demo-canvas"
          />
          <div
            style={{
              position: "fixed",
              left: 16,
              top: 16,
              zIndex: 1600,
              display: "flex",
              gap: 8,
            }}
          >
            {onBack ? (
              <Button
                size="small"
                icon={<ArrowLeftOutlined />}
                onClick={onBack}
              >
                {translate("shell.demo.back")}
              </Button>
            ) : null}
            <Button
              size="small"
              icon={demoTheme === "dark" ? <SunOutlined /> : <MoonOutlined />}
              onClick={toggleTheme}
            >
              {demoTheme === "dark"
                ? translate("appearance.light")
                : translate("appearance.dark")}
            </Button>
            <Button
              size="small"
              icon={<TranslationOutlined />}
              onClick={toggleLang}
            >
              {lang === "en" ? "中文" : "EN"}
            </Button>
          </div>
        </>
      ) : null}
    </ConfigProvider>
  );
}
