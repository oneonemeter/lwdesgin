import React, { useState, useEffect } from "react";
import { EChart } from "../common/EChart";
import { IProps } from "/@/interface";
import { message } from "antd";
import { Location } from "/@/plugins/commonPlugins/location";
import { translate } from "/@/utils/translate";
import { chartTitleOptions } from "../commonFields";
import { normalizeChartLegendData } from "../chartLegend";


const Pie = (props: IProps) => {
    const {
        lengendsData,
        title,
        titleColor,
        titleDirection,
        showTitle,
        labelColor,
        labelLineColor,
        lengendDataType,
        tooltipShow,
        tooltipBackgroundColor,
        tooltipColor,
        lengendIsShow,
        lengendColor,
        lengendDirection,
        nandingerShow,
        unit,
        ringAttrs,
        size,
        xPosition,
        yPosition,
        labelBackgroundColor,
        isShow,
        showDataType,
    } = props.changeData.values;
    const { lengendList, saveDataArr, value } =
        normalizeChartLegendData(lengendsData);
    const DEFAULT_OPTION = {
        /* title: {
      text: title || '',
      left: 'center'
    },*/
        // legend: {
        //   orient: 'vertical',
        //   left: 'left',
        // },
        tooltip: {
            trigger: "item",
        },
        series: [],
    };
    const [option, setOption] = useState(DEFAULT_OPTION);
    useEffect(() => {
        setOption((previousOption) => {
        const newOption = JSON.parse(JSON.stringify(previousOption));
        const newLengendArr = JSON.parse(JSON.stringify(lengendList));

        const newData = newLengendArr.map((lengend, idx) => {
            const currentData =
                value && typeof value[idx] == "number" ? value[idx] : 1;
            return {
                name: lengend.name /*? lengend.name : "未命名"*/,
                value: currentData,
                itemStyle: {
                    color: lengend.color,
                },
                label: {
                    color: labelColor,
                    backgroundColor: labelBackgroundColor,
                },

            };
        });

        newOption.legend = {
            orient: "vertical",
            // left: lengendDirection,
            left:Location(lengendDirection),
            show: lengendIsShow,
            textStyle: {
                color: lengendColor,
            },
        };
        newOption.title = chartTitleOptions({
            title,
            titleColor,
            titleDirection,
            showTitle,
        });
        newOption.series = [
            {
                labelLine: {
                    show: isShow ? isShow : true,
                    normal:{  
                        lineStyle: {
                           color: labelLineColor,// 修改引导线的颜色
                        }
                      },
                },
                label: {
                    show: isShow ? isShow : true,
        formatter:lengendDataType == "chart.dataDisplay.item"  ? null :lengendDataType == "chart.dataDisplay.percent" ?"{b} : {d} %" : "{b} : {c} " + unit + "",

                },
                type: "pie",
                radius: [ringAttrs, size + "%"],
                data: newData || [
                    { value: 1, name: translate("chart.legend.item1"), itemStyle: { color: "blue" } },
                ],
                roseType: nandingerShow ? "area" : nandingerShow,
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowOffsetX: 0,
                        shadowColor: "rgba(0, 0, 0, 0.5)",
                    },
                },
                center: [xPosition + "%", yPosition + "%"],
            },
        ];
        newOption.tooltip = {
            trigger: "item",
        formatter:showDataType == "chart.dataDisplay.percent" ? "{b} : {d} %" : "{b} : {c} " + unit + "",
           // formatter: "{b} : {c} " + unit + "",
            backgroundColor: tooltipBackgroundColor,
            show: tooltipShow,
            textStyle: {
                color: tooltipColor,
            },
        };

        return newOption;
        });
    }, [
        lengendList,
        saveDataArr,
        value,
        title,
        titleColor,
        titleDirection,
        showTitle,
        labelColor,
        labelLineColor,
        lengendDataType,
        tooltipShow,
        tooltipBackgroundColor,
        tooltipColor,
        lengendIsShow,
        lengendColor,
        lengendDirection,
        nandingerShow,
        unit,
        ringAttrs,
        size,
        xPosition,
        yPosition,
        labelBackgroundColor,
        isShow,
        showDataType,
    ]);

    return (
        <div style={{ width: "100%", height: "100%" }}>
            <EChart
                option={option}
                style={{ width: "100%", height: "100%", margin: "0 auto" }}
            />
        </div>
    );
};

export { Pie };
