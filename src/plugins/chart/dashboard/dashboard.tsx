import React, { Component } from "react";
import { EChart } from "../common/EChart";
import { IProps } from "/@/interface/dashboard";
import { Location } from "/@/plugins/commonPlugins/location";
const Dashboard = (props: IProps) => {
    const { values } = props.changeData;
    const titlePosition = Location(values.titleDirection);
    const titleOffsetX =
        titlePosition === "left" ? "-40%" : titlePosition === "right" ? "40%" : "0%";
    let pointColor = values.pointerColor;
    if(!values.pointfixed){
        if(values.chartData < values.part1Data){
            pointColor = values.part1Color
        }else if(values.chartData < values.part2Data){
            pointColor = values.part2Color
        }else{
            pointColor = values.part3Color
        }
    }

    const option = {
        // tooltip: {
        //     formatter: '{a} <br/>{b} : {c}%'
        // },
        
        series: [
            {
                radius: "80%", //修改表盘大小
                max: values.max,
                min: values.min,
                name: "Pressure",
                type: "gauge",
                startAngle:values.startAngle ? values.startAngle : 225,
                endAngle:values.endAngle ? values.endAngle : -45,
                title: {
                    // textStyle: {
                    fontWeight: "bolder",
                    // },
                    show: values.showTitle !== false,
                    fontSize: values.fontSize ? values.fontSize : 14,
                    color: values.titleColor,
                    offsetCenter: [titleOffsetX, "68%"],
                },
                axisTick: {
                    lineStyle: {
                      color: 'auto',
                    }
                  },
                splitLine: {
                    lineStyle: {
                      color: 'auto',
                    }
                  },
                axisLabel: {
                    fontSize: values.scaleSize ? values.scaleSize : 15,
                    color: values.scaleColor
                        ? values.scaleColor
                        : "black",
                    // distance: 25,
                    /* formatter: function (value) {
                      if (value === 0) {
                        return '';
                      }
                      return value + '';
                    }*/
                },
                axisLine: {
                    show: true,
                    lineStyle: {
                        // 属性lineStyle控制线条样式
                        width: 10, //这个是修改表盘宽度的属性
                        color: [
                            //表盘颜色
                            [
                                (Number(values.part1Data) - Number(values.min)) /
                                    (Number(values.max) - Number(values.min)),
                                values.part1Color
                                    ? values.part1Color
                                    : "#57C181",
                            ], //0-20%处的颜色
                            [
                                (Number(values.part2Data) - Number(values.min)) /
                                    (Number(values.max) - Number(values.min)),
                                values.part2Color
                                    ? values.part2Color
                                    : "#2CABE2",
                            ], //21%-80%处的颜色
                            [
                                1,
                                values.part3Color
                                    ? values.part3Color
                                    : "#FE504F",
                            ], //80%-100%处的颜色
                        ],
                    },
                },
                detail: {
                    formatter: "{value}",
                    color: values.chartColor,
                    textStyle:{
                        fontSize:values.chartSize,
                    }
                },
                pointer: {
                    //指针样式
                    itemStyle: {
                        color:pointColor,
                    },
                    length: "70%", //指针长度
                },
                data: [
                    {
                        value: values.chartData,
                        name: values.title,
                        
                    },
                ],
            },
        ],
    };
    return (
        <div style={{ width: "100%", height: "100%", position: "fixed" }}>
            <EChart
                option={option}
                // onEvents={onEvents}
                style={{ width: "100%", height: "100%", margin: "0 auto" }}
            />
        </div>
    );
};
export { Dashboard };
