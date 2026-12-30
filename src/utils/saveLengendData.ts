import EditorGraph from "../components/editor/graph";
import { Cell } from "@antv/x6";
import { normalizeChartLegendData } from "../plugins/chart/chartLegend";

/**
 * 更新cell中saveDataArr
 * number to <Array<number>>
 *
 * 自定义数据/历史数据可能缺少 saveDataArr，这里先归一化再写入，避免
 * JSON.parse(undefined) 或 copyDataArr[idx].push 抛错导致图表渲染空白。
 */
export const saveLengendData = (cellId: string, datakey: string) => {
    const cellView = EditorGraph.graph?.findViewByCell(cellId);
    const oldData: LooseObject | undefined = cellView?.cell.getData();
    if (!oldData) return;
    const lengendsData = oldData.values?.lengendsData;
    if (!lengendsData || typeof lengendsData !== "object") return;

    const { lengendList, value, saveDataArr } =
        normalizeChartLegendData(lengendsData);
    const copyDataArr = saveDataArr.map((series) =>
        Array.isArray(series) ? [...series] : []
    );

    value.forEach((numberData, idx) => {
        if (typeof numberData === "number") {
            while (copyDataArr.length <= idx) {
                copyDataArr.push([]);
            }
            if (!Array.isArray(copyDataArr[idx])) {
                copyDataArr[idx] = [];
            }
            copyDataArr[idx].push(numberData);
        }
    });

    cellView?.cell.setData(
        {
            ...oldData,
            values: {
                ...oldData.values,
                [datakey]: {
                    ...lengendsData,
                    lengendList,
                    value,
                    saveDataArr: copyDataArr,
                },
            },
        },
        { silent: true }
    );
};

/**
 * cell.replaceData 默认重绘
 * @param cellId string
 * @param data object
 * @param isSilent boolean 默认false
 */

export const replaceData = (
    cell: Cell,
    keyName: string,
    data: object,
    isSilent: boolean = false
) => {
    const oldData: LooseObject = cell.data;
    if (cell.replaceData) {
        cell.replaceData(
            {
                ...oldData,
                values: {
                    ...oldData.values,
                    [keyName]: data,
                },
            },
            { silent: isSilent }
        );
    } else {
        cell.data.values[keyName] = data;
    }
};

/**
 * cell.setData 默认重绘
 * @param cellId string
 * @param keyName string
 * @param value unknown
 * @param isSilent boolean 默认false
 */

export const setData = (
    cell: Cell,
    keyName: string,
    value: LooseValue,
    isSilent: boolean = false
) => {
    if (cell.setData) {
        cell.setData(
            {
                values: {
                    [keyName]: {
                        value,
                    },
                },
            },
            { silent: isSilent }
        );
    } else {
        cell.data.values[keyName] = value;
    }
};
