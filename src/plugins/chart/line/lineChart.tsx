import React, { useState, useEffect, useRef } from "react";
import { EChart } from "../common/EChart";
import dayjs from "dayjs";
import { saveLengendData } from "../../../utils/saveLengendData";
import EditorGraph from "../../../components/editor/graph";
import * as echarts from "echarts";
import { ChartProps } from "/@/interface";
import { clone, cloneDeep } from "lodash";
import { translate } from "/@/utils/translate";
import {
    getChartLegendSeriesData,
    normalizeChartLegendData,
} from "../chartLegend";
import { getFontFamily } from "/@/utils/fontFamily";
import { ChartType } from "/@/plugins/commonPlugins/location";

const X_AXIS_LABEL_MARGIN = 16;
const GRID_BOTTOM = 44;
const GRID_TOP_WITH_LEGEND = 60;
const GRID_TOP_WITHOUT_LEGEND = 20;
const DEFAULT_OPTION = {
    textStyle: {
        color: "white",
    },
    tooltip: {
        trigger: "axis",
    },
    legend: {
        data: [translate("chart.legend.item1")],
        // ECharts 6 图例默认贴底，会与 X 轴数据项重叠，这里统一放到顶部
        top: 0,
        bottom: "auto",
    },
    toolbox: {
        showTitle: true,
        show: true,
        feature: {
            saveAsImage: {},
        },
    },
    dataZoom: [
        {
            show: false,
            realtime: false,
        },
        {
            type: "inside",
            realtime: true,
        },
    ],
    grid: {
        top: 60,
        left: 50,
        right: 60,
        bottom: GRID_BOTTOM,
    },
    xAxis: [
        {
            type: "category",
            boundaryGap: true,
            data: Array<string>(),
        },
    ],
    yAxis: [
        {
            type: "value",
        },
    ],
    series: [],
};
const timer: Map<string, ReturnType<typeof setInterval>> = new Map();

export const LineChart = (props: ChartProps) => {
    const { isHistory } = props;
    const { values, cellId } = props.changeData;
    const { lengendsData, interval, selectAttr } = values;
    const { lengendList, saveDataArr } =
        normalizeChartLegendData(lengendsData);
    const [option, setOption] = useState<LooseObject>(DEFAULT_OPTION);
    const nowTime = useRef<unknown[]>([]);
    const optionRef = useRef(option);
    optionRef.current = option;
    const valuesRef = useRef(values);
    valuesRef.current = values;
    useEffect(() => {
        clearInterval(timer.get(cellId));
        if (isHistory) {
            return () => {
                clearInterval(timer.get(cellId));
            };
        }
        if (cellId && interval) {
            const timerCounter = setInterval(() => {
                const cellView = EditorGraph.graph.findViewByCell(cellId);
                if (cellView) {
                    saveLengendData(cellId, "lengendsData");
                }
                nowTime.current.push(dayjs().format("HH:mm:ss"));
                const nodeData = cellView?.cell.getData();
                if (!nodeData?.values?.lengendsData) return;
                const { lengendList, saveDataArr } =
                    normalizeChartLegendData(nodeData.values.lengendsData);
                const newOption: LooseObject = clone(optionRef.current);
                newOption.toolbox.show = valuesRef.current?.imgChoice
                    ? true
                    : false;
                newOption.dataZoom[0].show = valuesRef.current?.timeChoice;
                newOption.xAxis[0].data = nowTime.current;
                const lengendName = lengendList.map((lengend) => {
                    return lengend.name;
                });
                if (!isHistory) {
                    newOption.xAxis[0].data = nowTime.current;
                }
                newOption.legend.data = lengendName;
                newOption.series = lengendList.map((item, index) => {
                    return {
                        name: item.name,
                        type: ChartType(item.type),
                        showSymbol: false,
                        hoverAnimation: false,
                        itemStyle: {
                            normal: {
                                color: item.color, //折线点的颜色
                                lineStyle: {
                                    color: item.color, //折线的颜色
                                    width: 1.5,
                                },
                            },
                        },
                        areaStyle: {
                            color: valuesRef.current.areaIsShow
                                ? new echarts.graphic.LinearGradient(
                                      0,
                                      0,
                                      0,
                                      1,
                                      [
                                          {
                                              offset: 0,
                                              color: String(valuesRef.current.areaColor ?? ""),
                                          },
                                          {
                                              offset: 1,
                                              color: String(valuesRef.current.areaColor ?? ""),
                                          },
                                      ]
                                  )
                                : "rgba(58,77,233,0)",
                        },
                        data: getChartLegendSeriesData(saveDataArr, index) || [0],
                    };
                });
                setOption(newOption);
            }, Number(interval));
            timer.set(cellId, timerCounter);
        }
        return () => {
            clearInterval(timer.get(cellId));
        };
    }, [cellId, interval, isHistory]);
    useEffect(() => {
        setOption((previousOption) => {
            const newOption: LooseObject = cloneDeep(previousOption);
            const lengendName = lengendList.map((lengend) => lengend.name);
            const xAxisValues = Array.isArray(values.xAxisData)
                ? values.xAxisData
                : [];
            const hasXAxisData = xAxisValues.length > 0;

            newOption.xAxis[0].data = hasXAxisData
                ? xAxisValues
                : nowTime.current;
            newOption.xAxis[0].show = values.xAxisShow !== false;
            newOption.xAxis[0].boundaryGap = values.xAxisBound ?? true;
            newOption.xAxis[0].axisLine = {
                lineStyle: { color: values.xAxisColor },
            };
            newOption.xAxis[0].axisLabel = {
                color: values.xAxisFontColor,
                fontFamily: getFontFamily(values.itemFontFamily),
                fontSize: values.itemFontSize,
                margin: X_AXIS_LABEL_MARGIN,
            };
            newOption.yAxis[0].show = values.yAxisShow !== false;
            newOption.yAxis[0].boundaryGap = values.yAxisBound ?? true;
            newOption.yAxis[0].axisLine = {
                lineStyle: { color: values.yAxisColor },
            };
            newOption.yAxis[0].axisLabel = {
                color: values.yAxisFontColor,
            };
            newOption.legend.data = lengendName;
            newOption.legend.show = values.lengendIsShow;
            newOption.legend.textStyle = {
                color: values.lengendColor,
                fontFamily: getFontFamily(values.itemFontFamily),
                fontSize: values.itemFontSize,
            };
            newOption.series = lengendList.map((item, index) => {
                const staticData =
                    getChartLegendSeriesData(saveDataArr, index) ?? [];
                return {
                    name: item.name,
                    type: ChartType(item.type),
                    showSymbol: false,
                    hoverAnimation: false,
                    itemStyle: {
                        normal: {
                            color: item.color, //折线点的颜色
                            lineStyle: {
                                color: item.color, //折线的颜色
                                width: 1.5,
                            },
                        },
                    },
                    areaStyle: {
                        color: values.areaIsShow
                            ? new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                                  {
                                      offset: 0,
                                      color: String(values.areaColor ?? ""),
                                  },
                                  {
                                      offset: 1,
                                      color: String(values.areaColor ?? ""),
                                  },
                              ])
                            : "rgba(58,77,233,0)",
                    },
                    // 未配置数据时保持空折线，不再生成随机数据图形
                    data: staticData,
                };
            });
            return newOption;
        });
    }, [
        isHistory,
        lengendsData,
        lengendList,
        saveDataArr,
        selectAttr,
        values.areaColor,
        values.areaIsShow,
        values.lengendColor,
        values.lengendIsShow,
        values.itemFontFamily,
        values.itemFontSize,
        values.xAxisData,
        values.xAxisShow,
        values.xAxisColor,
        values.xAxisFontColor,
        values.xAxisBound,
        values.yAxisShow,
        values.yAxisColor,
        values.yAxisFontColor,
        values.yAxisBound,
    ]);

    useEffect(() => {
        setOption((previousOption) => {
            const newOption: LooseObject = cloneDeep(previousOption);
            newOption.toolbox.show = values?.imgChoice ? true : false;
            newOption.dataZoom[0].show = values?.timeChoice;
            return newOption;
        });
    }, [values?.imgChoice, values?.timeChoice]);

    useEffect(() => {
        setOption((previousOption) => {
            const newOption: LooseObject = cloneDeep(previousOption);
            newOption.grid.top =
                values?.lengendIsShow === false
                    ? GRID_TOP_WITHOUT_LEGEND
                    : GRID_TOP_WITH_LEGEND;
            return newOption;
        });
    }, [values?.lengendIsShow]);

    return (
        <EChart
            style={{
                width: "100%",
                //height: "100%",
                height: isHistory
                    ? "calc(100% - 15%)"
                    : "100%",
                margin: "0 auto",
            }}
            notMerge={true}
            option={option}
        />
    );
};
