import React, { useState, useEffect } from "react";
import { EChart } from "../common/EChart";
import { IProps } from "/@/interface";
import{message} from "antd";
import { Location } from "/@/plugins/commonPlugins/location";
import { chartTitleOptions } from "../commonFields";
import { normalizeChartLegendData } from "../chartLegend";

const Radar = (props: IProps) => {
  const { 
    lengendsData, 
    title,
    titleColor,
    titleDirection,
    showTitle,
    tooltipShow,
    tooltipBackgroundColor,
    tooltipColor,
    maxValue,
    areaColor,
   } = props.changeData.values
  const { lengendList, saveDataArr, value } =
    normalizeChartLegendData(lengendsData)
  const DEFAULT_OPTION = {
    title: {
    //  text: 'Basic Radar Chart'
    //titleColor
    text: title,
    },
    legend: {
    },
    radar: {
      indicator: [
        // { name: 'Sales', max: 6500 },
        // { name: 'Administration', max: 16000 },
        // { name: 'Information Technology', max: 30000 },
        // { name: 'Customer Support', max: 38000 },
        // { name: 'Development', max: 52000 },
        // { name: 'Marketing', max: 25000 }
      ]
    },
    series: [],
  }
  const [option, setOption] = useState(DEFAULT_OPTION);
  useEffect(() => {
    setOption((previousOption) => {
    const newOption = JSON.parse(JSON.stringify(previousOption))
    const newLengendArr = JSON.parse(JSON.stringify(lengendList))

    

    const data:unknown[] = [];
    newLengendArr.forEach(lengend => {
      data.push({
        name:lengend.name,
        max:maxValue
      })
    });
  
    newOption.radar.indicator = data;
    const nowValue = value?.map((v,index)=>{
      if(!v){
        return 1
      }else{
        return value[index]
      }
    })
    newOption.series = [
      {
        name: '',
        type: 'radar',
        data: [
          {
            value:nowValue,
          //  name: 'Allocated Budget'
          },
     
        ],
        symbol: 'none',
        areaStyle: {
          color:areaColor,
        },
      }
    ]
    newOption.tooltip = {
      trigger: 'item',
      //formatter: "{b} : {c}"+unit? unit : defaultUnit +""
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
    return newOption
    })
  }, [
    lengendList,
    saveDataArr,
    title,
    value,
    areaColor,
    maxValue,
    titleColor,
    titleDirection,
    showTitle,
    tooltipBackgroundColor,
    tooltipColor,
    tooltipShow,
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


export { Radar }
