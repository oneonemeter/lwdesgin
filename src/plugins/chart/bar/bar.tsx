import React, { useState, useEffect } from "react";
import { EChart } from "../common/EChart";
import { IProps } from "/@/interface";
import { Location, Reverse } from "/@/plugins/commonPlugins/location";
import { translate } from "/@/utils/translate";
import { chartTitleOptions } from "../commonFields";
import { normalizeChartLegendData } from "../chartLegend";
import { getFontFamily } from "/@/utils/fontFamily";

const Bar = (props: IProps) => {
  const { 
    lengendsData, 
    title,
    titleColor,
    titleDirection,
    showTitle,
    direction,
    itemFontFamily,
    itemFontSize,
    itemColor,
    tooltipShow,
    tooltipBackgroundColor,
    tooltipColor,
   // lengendIsShow,
    //lengendColor,
   // nandingerShow,
    unit,
    xAxisShow,
    xAxisColor,
    xAxisFontColor,
    xAxisBound,
    yAxisShow,
    yAxisColor,
    yAxisFontColor,
    yAxisBound,
    markLineShow,
    markLineValue,
    markLineColor,
   // ringAttrs,
   // size,
   // xPosition,
   // yPosition,
    maxValue,
    labelBackgroundColor,
    showBackground,
    isShow
   } = props.changeData.values
  const { lengendList, saveDataArr, value } =
    normalizeChartLegendData(lengendsData)
  const DEFAULT_OPTION = {
   /* title: {
      text: title || '',
      left: 'center'
    },*/
    legend: {
      //orient: 'vertical',
      left: 'right',
      data:[translate("chart.legend.item1")]
    },
    grid: {
      containLabel:true
  },
    xAxis: {
      type: 'value',
     // boundaryGap: [0, 0.01]
    },
    yAxis: {
      type: 'category',
   //   data: ['Brazil', 'Indonesia', 'USA', 'India', 'China', 'World']
    },
    tooltip: {
      trigger: 'axis',
    },
    series: [],
  }
  const [option, setOption] = useState(DEFAULT_OPTION);
  useEffect(() => {
    setOption((previousOption) => {
    const newOption = JSON.parse(JSON.stringify(previousOption))
    const newLengendArr = JSON.parse(JSON.stringify(lengendList))

    const newData = newLengendArr.map((lengend, idx) => {
      const currentData = (value && typeof (value[idx]) == 'number') ? value[idx] : 1
      return {
        name: lengend.name/*? lengend.name : "未命名"*/,
        value: currentData,
        itemStyle:{
          color:lengend.color
        },
        label:{
          color:itemColor,
          fontFamily:getFontFamily(itemFontFamily),
          fontSize:itemFontSize,
          backgroundColor:labelBackgroundColor,
        }
      }
    });
  //   xAxis: {
  //     type: 'value',
  //    // boundaryGap: [0, 0.01]
  //   },
  //   yAxis: {
  //     type: 'category',
  //  //   data: ['Brazil', 'Indonesia', 'USA', 'India', 'China', 'World']
  //   },
    const data:string[] = [];
    newLengendArr.forEach(lengend => {
      data.push(lengend.name)
    });
    const categoryLabel = {
      color: itemColor,
      fontFamily: getFontFamily(itemFontFamily),
      fontSize: itemFontSize,
    };
    if(Reverse(direction) == "left"){
     
      newOption.xAxis = {
        type: 'value',
        max:maxValue,
        show:xAxisShow,
        boundaryGap:xAxisBound, //留白
        axisLine:{  //刻度线颜色
          lineStyle:{
            color:xAxisColor,
          }
        },
        axisLabel:{ //刻度标签文字的颜色，支持回调函数。
          color:xAxisFontColor,
          // rotate:20
        }
      }
      newOption.yAxis = {
        type: 'category',
        data:data,
        show:yAxisShow,
        boundaryGap:yAxisBound, //留白
        axisLine:{  //刻度线颜色
          lineStyle:{
            color:yAxisColor,
          }
        },
        axisLabel: categoryLabel
      };
      newOption.grid={
        containLabel:true
      }
    }else{
      newOption.xAxis = {
        type: 'category',
        data:data,
        show:xAxisShow,
        boundaryGap:xAxisBound, //留白
        axisLine:{  //刻度线颜色
          lineStyle:{
            color:xAxisColor,
          }
        },
        axisLabel: categoryLabel
      }
      newOption.yAxis = {
        type: 'value',
        max:maxValue,
        show:yAxisShow,
        boundaryGap:yAxisBound, //留白
        axisLine:{  //刻度线颜色
          lineStyle:{
            color:yAxisColor,
          }
        },
        axisLabel:{ //刻度标签文字的颜色，支持回调函数。
          color:yAxisFontColor,
        }
      };
      newOption.grid={
        containLabel:true
      }

    }
   // newOption.legend.data = data;
    //console.log(newData)
    newOption.series = [
      {
      //  name:"数据项1",
        label: {
          show: isShow !== false,
        },
        type: "bar",
        data: newData || [{ value: 1, name: translate("chart.legend.item1"),itemStyle:{color:"blue"} }],
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          }
        },
        showBackground: showBackground,
        markLine: {       //辅助线
          silent: markLineShow,             //基线显示 隐藏   
          lineStyle: {
              normal: {
                  color: markLineColor,   // 这儿设置安全基线颜色
                  width: 1,
              }
          },
          data: markLineShow ?
          (Reverse(direction) == "left" ?
            [{
                xAxis: markLineValue         // 安全基线 2
            }] :
            [{
                yAxis: markLineValue        // 安全基线 1
            }]) : "",
        }

      }
    ]
    newOption.tooltip = {
      trigger: 'item',
      //formatter: "{b} : {c}"+unit? unit : defaultUnit +""
      formatter: "{b} : {c} "+unit+"",
      backgroundColor :tooltipBackgroundColor,
      textStyle:{
        color:tooltipColor,
      },
      show:tooltipShow,
    };
    newOption.title = chartTitleOptions({
      title,
      titleColor,
      titleDirection,
      showTitle,
    });
    newOption.legend = {
      ...newOption.legend,
      textStyle: {
        color: itemColor,
        fontFamily: getFontFamily(itemFontFamily),
        fontSize: itemFontSize,
      },
    };

    return newOption
    })
  }, [
    lengendList,
    saveDataArr,
    value,
    itemFontFamily,
    itemFontSize,
    itemColor,
    labelBackgroundColor,
    direction,
    maxValue,
    xAxisShow,
    xAxisBound,
    xAxisColor,
    xAxisFontColor,
    yAxisShow,
    yAxisBound,
    yAxisColor,
    yAxisFontColor,
    isShow,
    showBackground,
    markLineShow,
    markLineValue,
    markLineColor,
    unit,
    tooltipBackgroundColor,
    tooltipColor,
    tooltipShow,
    title,
    titleColor,
    titleDirection,
    showTitle,
  ])


  return (
    <div style={{ width: '100%', height: '100%' }}>
      <EChart
        option={option}
        style={{ width: '100%', height: '100%', margin: '0 auto' }}
      />
    </div>
  )
}


export { Bar }
