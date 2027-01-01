import { Node } from "@antv/x6";

export interface ChartLegendItem {
    name: string;
    type?: string;
    color?: string;
    dataKey: string;
    key?: unknown;
}

export interface ChartLegendValue {
    value?: Array<string | number | boolean | undefined>;
    lengendList: ChartLegendItem[];
    saveDataArr: number[][];
}

/**
 * 图表组件通过 changeData.values 读取的纯值。
 * node.data.values[key] 直接是这里的标量或领域对象，不再有 attr 包装层。
 */
export interface valuesInterface {
    lengendsData: ChartLegendValue;
    title?: string;
    titleColor?: string;
    titleDirection?: string;
    showTitle?: boolean;
    interval?: number;
    fontColor?: string;
    unit?: string;
    isShow?: boolean;
    lengendIsShow?: boolean;
    lengendColor?: string;
    direction?: string;
    areaColor?: string;
    areaIsShow?: boolean;
    selectAttr?: string;
    labelColor?: string;
    itemFontFamily?: string;
    itemFontSize?: number;
    itemColor?: string;
    itemColors?: Record<string, string>;
    itemFontColor?: string;
    tooltipShow?: boolean;
    tooltipBackgroundColor?: string;
    tooltipColor?: string;
    labelBackgroundColor?: string;
    ringAttrs?: number;
    size?: number;
    xPosition?: number;
    yPosition?: number;
    nandingerShow?: boolean;
    showBackground?: boolean;
    maxValue?: number;
    showDataType?: string;
    lengendDirection?: string;
    labelLineColor?: string;
    lengendDataType?: string;
    chartType?: string;
    smooth?: string;
    xAxisShow?: boolean;
    xAxisColor?: string;
    xAxisFontColor?: string;
    xAxisBound?: boolean;
    xAxisData?: string[];
    yAxisShow?: boolean;
    yAxisColor?: string;
    yAxisFontColor?: string;
    yAxisBound?: boolean;
    markLineShow?: boolean;
    markLineValue?: number;
    markLineColor?: string;
    imgChoice?: boolean;
    timeChoice?: boolean;
}
export interface chanDataInterface {
    values: valuesInterface;
    cellId: string;
    node?: Node;
}
export interface IProps {
    changeData: chanDataInterface;
}
export interface ChartProps extends IProps {
    isHistory: boolean;
}
