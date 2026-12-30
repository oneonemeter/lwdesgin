import React, { useState, useEffect } from "react";
import { EChart } from "../common/EChart";
import { IProps } from "/@/interface";
import { Location } from "/@/plugins/commonPlugins/location";
import { translate } from "/@/utils/translate";
import { chartTitleOptions } from "../commonFields";
import { normalizeChartLegendData } from "../chartLegend";



const Funnelplot = (props: IProps) => {
    const { 
        lengendsData, 
        title, 
        titleColor, 
        titleDirection,
        showTitle,
        lengendIsShow, 
        unit,
        tooltipShow,
        tooltipBackgroundColor,
        tooltipColor,
        showDataType,
     } = props.changeData.values;
    const { lengendList, saveDataArr, value } =
        normalizeChartLegendData(lengendsData);
    const DEFAULT_OPTION = {
        title: {
            text: translate("chart.funnelplot"),
            textStyle: {
                color: "black",
            },
        },
        // legend: null,
        series: [],
    };
    const [option, setOption] = useState(DEFAULT_OPTION);
    useEffect(() => {
        setOption((previousOption) => {
        const newOption = JSON.parse(JSON.stringify(previousOption));

        const name: string[] = [];
        const newData = lengendList.map((lengend, idx) => {
            const currentData =
                value && typeof value[idx] == "number" ? value[idx] : 1;

            name.push(lengend.name);
            return {
                name: lengend.name,

                value: currentData,
                itemStyle: {
                    color: lengend.color,
                },
            };
        });

        newOption.legend = {
            orient: "vertical",
            show: lengendIsShow,
             left: 'left',
        };

        newOption.tooltip = {
            trigger: "item",
            //formatter: "{b} : {c}"+unit? unit : defaultUnit +""
        formatter:showDataType == "chart.dataDisplay.percent" ? "{b} : {d} %" : "{b} : {c} " + unit + "",
            show: tooltipShow,
            backgroundColor: tooltipBackgroundColor,
            textStyle: {
                color: tooltipColor,
            },
        };
        newOption.title = chartTitleOptions({
            title,
            titleColor,
            titleDirection,
            showTitle,
        });
        // newOption.title.text = title || "";
        // newOption.title.textStyle.color = titleColor || "black";
        newOption.series = [
            {
                type: "funnel",
                left: "10%",
                top: 60,
                bottom: 60,
                width: "80%",
                min: 0,
                max: 100,
                minSize: "0%",
                maxSize: "100%",
                sort: "descending",
                gap: 2,
                label: {
                    show: true,
                    position: "inside",
                },
                labelLine: {
                    length: 10,
                    lineStyle: {
                        width: 1,
                        type: "solid",
                    },
                },
                itemStyle: {
                    borderColor: "#fff",
                    borderWidth: 1,
                },
                emphasis: {
                    label: {
                        fontSize: 20,
                    },
                },
                data: newData || [{ value: 60, name: translate("chart.funnel.visit") }],
            },
        ];
        return newOption;
        });
    }, [
        lengendList,
        saveDataArr,
        title,
        value,
        lengendIsShow,
        showDataType,
        titleColor,
        titleDirection,
        showTitle,
        tooltipBackgroundColor,
        tooltipColor,
        tooltipShow,
        unit,
    ]);

    return (
        <div style={{ width: "100%", height: "100%", position: "fixed" }}>
            <EChart
                option={option}
                style={{ width: "100%", height: "100%", margin: "0 auto" }}
            />
        </div>
    );
};
export { Funnelplot };
