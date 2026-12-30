import type { ChartLegendItem, ChartLegendValue } from "/@/interface";

/** 缺失字段时复用的稳定空数组，避免每次渲染新建引用导致 effect 反复执行。 */
const EMPTY_LENGEND_LIST: ChartLegendItem[] = [];
const EMPTY_VALUE: NonNullable<ChartLegendValue["value"]> = [];
const EMPTY_SAVE_DATA_ARR: number[][] = [];

export interface NormalizedChartLegendValue {
  lengendList: ChartLegendItem[];
  value: NonNullable<ChartLegendValue["value"]>;
  saveDataArr: number[][];
}

/**
 * 归一化图表数据项数据。
 *
 * 自定义数据或历史数据中的 lengendsData 可能缺少 saveDataArr（或 value /
 * lengendList）。统一降级为空数组；字段本身合法时保留原引用，避免破坏组件
 * effect 依赖的引用比较。
 */
export function normalizeChartLegendData(
  lengendsData?: Partial<ChartLegendValue> | null
): NormalizedChartLegendValue {
  const legend =
    lengendsData && typeof lengendsData === "object" ? lengendsData : {};
  return {
    lengendList: Array.isArray(legend.lengendList)
      ? legend.lengendList
      : EMPTY_LENGEND_LIST,
    value: Array.isArray(legend.value) ? legend.value : EMPTY_VALUE,
    saveDataArr: Array.isArray(legend.saveDataArr)
      ? legend.saveDataArr
      : EMPTY_SAVE_DATA_ARR,
  };
}

/** 读取指定数据项的曲线数据；缺失或非法时返回 undefined，由调用方决定兜底值。 */
export function getChartLegendSeriesData(
  saveDataArr: number[][] | undefined,
  index: number
): number[] | undefined {
  if (!Array.isArray(saveDataArr)) return undefined;
  const series = saveDataArr[index];
  return Array.isArray(series) ? series : undefined;
}
