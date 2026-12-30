import { useEffect, useRef, type CSSProperties } from "react";
import * as echarts from "echarts";
import type { EChartsType } from "echarts";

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
  const chartRef = useRef<EChartsType | null>(null);
  const onChartReadyRef = useRef(onChartReady);

  useEffect(() => {
    onChartReadyRef.current = onChartReady;
  }, [onChartReady]);

  // 初始化、销毁以及容器尺寸监听
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return undefined;

    const chart = echarts.init(element);
    chartRef.current = chart;
    onChartReadyRef.current?.(chart);

    let disposed = false;
    let resizeFrame = 0;
    const resize = () => {
      if (disposed) return;
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (!disposed) chart.resize();
      });
    };

    let observer: ResizeObserver | undefined;
    if (autoResize && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resize);
      observer.observe(element);
    }
    if (autoResize) {
      window.addEventListener("resize", resize);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(resizeFrame);
      observer?.disconnect();
      if (autoResize) {
        window.removeEventListener("resize", resize);
      }
      chart.dispose();
      chartRef.current = null;
    };
  }, [autoResize]);

  // 配置更新时调用原生 setOption
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.setOption(option as Parameters<EChartsType["setOption"]>[0], {
      notMerge,
      lazyUpdate,
    });
  }, [option, notMerge, lazyUpdate, autoResize]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: "100%", height: "100%", ...style }}
    />
  );
}

export default EChart;
