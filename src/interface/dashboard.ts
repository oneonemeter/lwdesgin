/**
 * 仪表盘组件的纯值属性。
 */
export interface valuesInterface {
    chartData: number;
    title: string;
    titleColor?: string;
    titleDirection?: string;
    showTitle?: boolean;
    part1Data: number;
    part2Data: number;
    part3Data: number;
    max: number;
    min: number;
    fontSize: number;
    pointerColor: string;
    scaleSize: number;
    part1Color: string;
    part2Color: string;
    part3Color: string;
    scaleColor?: string;
    fontColor?: string;
    chartColor?: string;
    startAngle?: number;
    endAngle?: number;
    pointfixed?: boolean;
    chartSize?: number;
}
export interface chanDataInterface {
    values: valuesInterface,
    cellId?: string,
}
export interface IProps {
    changeData: chanDataInterface
}
