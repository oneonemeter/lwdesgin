import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { EChartsType } from "echarts/core";

export interface EChartProps {
  /** ECharts 配置项 */
  option: LooseObject;
  /** 容器样式，默认宽高 100% */
  style?: CSSProperties;
  className?: string;
  /** 是否不与旧配置合并 */
  notMerge?: boolean;
  /** 是否延迟更新 */
  lazyUpdate?: boolean;
  /** 是否监听容器大小变化自动 resize */
  autoResize?: boolean;
  /** 图表实例创建完成回调，可用于获取原生 ECharts 实例 */
  onChartReady?: (instance: EChartsType) => void;
}

/**
 * 原生 ECharts 的轻量 React 封装。
 *
 * 替代 echarts-for-react：只保留当前项目需要的 init / setOption / resize / dispose 能力，
 * 直接使用 echarts 原生 API，避免额外依赖和 React 19 兼容层。
 * ECharts 运行时通过动态 import 加载（见 echartsRuntime.ts），不进入首屏主包。
 */
export function EChart({
  option,
  style,
  className,
  notMerge = false,
  lazyUpdate = false,
  autoResize = true,
  onChartReady,
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [chart, setChart] = useState<EChartsType | null>(null);
  const onChartReadyRef = useRef(onChartReady);

  useEffect(() => {
    onChartReadyRef.current = onChartReady;
  }, [onChartReady]);

  // 按需加载 ECharts 运行时并初始化实例；卸载时销毁
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return undefined;

    let disposed = false;
    let instance: EChartsType | null = null;

    import("../echartsRuntime")
      .then(({ echarts }) => {
        if (disposed) return;
        instance = echarts.init(element);
        setChart(instance);
        onChartReadyRef.current?.(instance);
      })
      .catch((error) => {
        console.error("Failed to load ECharts runtime", error);
      });

    return () => {
      disposed = true;
      instance?.dispose();
      instance = null;
      setChart(null);
    };
  }, []);

  // 配置更新时调用原生 setOption
  useEffect(() => {
    if (!chart) return;
    chart.setOption(option as Parameters<EChartsType["setOption"]>[0], {
      notMerge,
      lazyUpdate,
    });
  }, [chart, option, notMerge, lazyUpdate]);

  // 容器尺寸变化时自动 resize
  useEffect(() => {
    if (!chart || !autoResize) return undefined;
    const element = containerRef.current;
    if (!element) return undefined;

    let resizeFrame = 0;
    const resize = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (!chart.isDisposed()) chart.resize();
      });
    };

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resize);
      observer.observe(element);
    }
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(resizeFrame);
      observer?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [chart, autoResize]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: "100%", height: "100%", ...style }}
    />
  );
}

export default EChart;
