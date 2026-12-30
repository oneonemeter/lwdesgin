import { describe, expect, it } from "vitest";
import {
  getChartLegendSeriesData,
  normalizeChartLegendData,
} from "/@/plugins/chart/chartLegend";

describe("chart legend data", () => {
  it("缺少 saveDataArr 时降级为空数组且引用稳定", () => {
    const source = {
      value: [1],
      lengendList: [{ name: "数据项1", dataKey: "lengendsData" }],
    };
    const first = normalizeChartLegendData(source);
    const second = normalizeChartLegendData(source);
    expect(first.saveDataArr).toEqual([]);
    expect(first.value).toBe(source.value);
    expect(first.lengendList).toBe(source.lengendList);
    expect(second.saveDataArr).toBe(first.saveDataArr);
  });

  it("lengendsData 缺失时返回稳定空数组", () => {
    const first = normalizeChartLegendData(undefined);
    const second = normalizeChartLegendData(undefined);
    expect(first).toEqual({
      lengendList: [],
      value: [],
      saveDataArr: [],
    });
    expect(second.lengendList).toBe(first.lengendList);
    expect(second.value).toBe(first.value);
    expect(second.saveDataArr).toBe(first.saveDataArr);
  });

  it("按数据项读取序列数据，缺失或非法时返回 undefined", () => {
    expect(getChartLegendSeriesData([[1, 2], [3]], 1)).toEqual([3]);
    expect(getChartLegendSeriesData([], 0)).toBeUndefined();
    expect(
      getChartLegendSeriesData(undefined, 0)
    ).toBeUndefined();
    expect(
      getChartLegendSeriesData([null as unknown as number[]], 0)
    ).toBeUndefined();
  });
});
