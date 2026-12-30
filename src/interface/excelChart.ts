import { CellView } from "@antv/x6";
import type { DateSelectionObj } from "/@/components/common/selectionDate";
import React from "react";
export interface valuesInterface {
    tableSource?: unknown;
    filterTime?: DateSelectionObj;
    pageSize?: number;
    backgroundColor?: string;
    checkedColor?: string;
    tableHeadColor?: string;
    tableBodyColor?: string;
    searchColor?: string;
    searchButtonColor?: string;
    searchFontColor?: string;
    searchButtonFontColor?: string;
    selectAttr?: string;
    deviceName?: string;
    productName?: string;
}
export interface configInterface {
    values: valuesInterface;
    cellView: CellView;
    columnsKeys?: React.Key[];
}
export interface IProps {
    config: configInterface;
    node;
}
