import { Node, Graph, Cell } from "@antv/x6";
import { getCellName } from "/@/plugins";
import intl from "react-intl-universal";
import { defaultPorts } from "/@/plugins/ports";
import { CLOUDCOMPONENT_GROUPCHILD } from "../../../common/constants";
import { wrapGroupComponentChild } from "/@/utils";

interface childData {
    nodeJSON: string;
    ref: {
        x: number;
        y: number;
    };
}

export const dismissGroup = (parentNode): Cell[] => {
    const children: Cell[] = parentNode?.getChildren();
    if (!children) return parentNode?.remove();
    const childs = children.map((child) => {
        child.setParent(null);
        wrapGroupComponentChild(child, false);
        return child;
    });
    parentNode?.setChildren(null);
    parentNode?.setData({ children: null });
    parentNode?.remove();
    return childs;
};

const getCellJSON = (cell: Cell): string => {
    const json = JSON.stringify(cell, function (key, value) {
        if (
            key == "id" ||
            key == "position" ||
            key == CLOUDCOMPONENT_GROUPCHILD ||
            key == "parent"
        ) {
            return undefined;
        } else {
            return value;
        }
    });
    return json;
};

export const getChildrenData = (parent: Node, selectCells?): childData[] => {
    const { x, y } = parent.position();
    const parentX = x;
    const parentY = y;
    const nodesData: childData[] = [];
    const currentCells = selectCells || parent.getChildren();
    currentCells?.forEach((cell) => {
        if (!cell.isNode()) return;
        if (cell.getChildren() !== null) {
            dismissGroup(cell)?.forEach((child) => {
                if (!child.isNode()) return;
                const cloneCell = getCellJSON(child);
                const { x, y } = child.position();
                const childData: childData = {
                    nodeJSON: cloneCell,
                    ref: {
                        x: x - parentX,
                        y: y - parentY,
                    },
                };
                nodesData.push(childData);
            });
        }

        const cloneCell = getCellJSON(cell);
        const { x, y } = cell.position();
        const childData: childData = {
            nodeJSON: cloneCell,
            ref: {
                x: x - parentX,
                y: y - parentY,
            },
        };
        cell && nodesData.push(childData);
    });
    return nodesData;
};

export const groupComponent = (graph: Graph, cells: Cell[]): Node | null => {
    graph.startBatch("groupComponent");
    const xArr: number[] = [];
    const yArr: number[] = [];

    if (!(cells?.length > 0)) return null;

    let hasNode = false;

    cells.forEach((cell) => {
        if (cell?.isNode()) {
            hasNode = true;
            const { x, y } = cell.position();
            const { width, height } = cell.size();

            xArr.push(x, x + width);
            yArr.push(y, y + height);
        }
    });

    if (!hasNode) return null;

    const minx = Math.min(...xArr);
    const miny = Math.min(...yArr);
    const maxx = Math.max(...xArr);
    const maxy = Math.max(...yArr);

    // 生成新节点作为边框
    const parent = graph.addNode({
        x: minx,
        y: miny,
        width: maxx - minx,
        height: maxy - miny,
        data: {
            cellName: getCellName(graph, intl.get("group")),
            _cloudComponent: true,
        },
        attrs: {
            body: {
                fill: "transparent",
                strokeWidth: 0,
            },
        },
        ports: defaultPorts,
    });
    const cellChilds: Cell[] = [];
    cells.forEach((cell) => {
        if (cell?.isNode()) {
            const childs = cell.getChildren();
            if (childs?.length) {
                dismissGroup(cell);
                childs.forEach((child) => {
                    child.setParent(parent);
                    cellChilds.push(child);
                });
            } else {
                cell.setParent(parent);
                cellChilds.push(cell);
            }
        }
    });
    // 移到最上层，禁止拖拽子节点
    parent.toFront();
    parent.setChildren(cellChilds);
    const nodesData = getChildrenData(parent, cellChilds);
    parent.setData({ children: nodesData });
    graph.stopBatch("groupComponent");
    return parent as Node;
};
