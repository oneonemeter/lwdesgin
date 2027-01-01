import React, { useEffect, useState, memo } from "react";
import { ConfigPage } from "./ConfigPage";
import { ConfigEdge } from "./ConfigEdge";
import { ConfigNode } from "./ConfigNode";

import EditorGraph from "../graph";
import { GraphCellEvent, GraphEvent, SelectType } from "/@/common/constants";
import styles from "./index.module.less";
import { useLocale } from "/@/locale/useLocale";
interface IndexProps {
    pageIndex: number;
}

const ConfigPanel = memo((props: IndexProps) => {
    // 订阅语言切换，语言变化时重新渲染右侧面板
    useLocale();
    const [type, setType] = useState<SelectType>(SelectType.Page);
    const [id, setId] = useState("");

    useEffect(() => {
        const graph = EditorGraph.graph;

        /** 切换到指定单元格的属性面板 */
        const showCell = (cell) => {
            if (!cell) return;
            setId(cell.id);
            setType(cell.isNode() ? SelectType.Node : SelectType.Edge);
        };

        const showPage = () => {
            setType(SelectType.Page);
        };

        graph.on(GraphEvent.onClick, showPage);
        graph.on(GraphEvent.onContextMenu, showPage);
        const handleCellMouseDown = ({ cell }) => {
            showCell(cell);
            if (cell.data?.moveable != null && cell.data.moveable == false) {
                graph.unselect(cell);
            }
        };
        const handleCellContextMenu = ({ cell }) => {
            showCell(cell);
            if (graph.isSelected(cell) == false) {
                // 与 draw.io 一致：右键未选中的组件时只选中它，避免把原选区一起带入菜单命令
                graph.resetSelection(cell);
            }
        };
        graph.on(GraphCellEvent.onMouseDown, handleCellMouseDown);
        graph.on(GraphCellEvent.onContextMenu, handleCellContextMenu);
        // 选中变化时同步属性面板：部分组件（如 3D 视口点击模型、或内部拦截了
        // pointerdown/mousedown 的组件）不会触发 X6 的 cell:mousedown，
        // 仅靠 mousedown 会导致切到页面属性后无法切回节点属性
        const handleCellSelected = ({ cell }) => {
            showCell(cell);
        };
        graph.on("cell:selected", handleCellSelected);
        const handleShowConfig = ({ cell }) => {
            showCell(cell);
        };
        graph.on(GraphCellEvent.onShowConfig, handleShowConfig);

        const changeType = () => {
            setType(SelectType.Page);
        };
        const changeType2 = (e) => {
            if (e.cell) {
                if (e.cell.data) {
                    setId(e.cell.id);
                    setType(SelectType.Node);
                    // e.cell.data.cellName+='copy' + (Math.random()*100000).toString(36).slice(2,4);
                    // EditorGraph.graph.select
                    EditorGraph.graph.cleanSelection();
                    EditorGraph.graph.select(e.cell);
                } else {
                    setType(SelectType.Page);
                }
            } else {
                setType(SelectType.Page);
            }
        };
        graph.on("cell:removed", changeType);
        graph.on("change:appPage", changeType);
        graph.on("node:added", changeType2);
        // graph.on("edge:added", changeType);
        return () => {
            graph.off(GraphEvent.onClick, showPage);
            graph.off(GraphEvent.onContextMenu, showPage);
            graph.off(GraphCellEvent.onMouseDown, handleCellMouseDown);
            graph.off(GraphCellEvent.onContextMenu, handleCellContextMenu);
            graph.off("cell:selected", handleCellSelected);
            graph.off(GraphCellEvent.onShowConfig, handleShowConfig);
            graph.off("cell:removed", changeType);
            graph.off("change:appPage", changeType);
            graph.off("node:added", changeType2);
            // graph.off("edge:added", changeType);
        };
    }, []);

    return (
        <div className={styles.config}>
            {type === SelectType.Page && <ConfigPage {...props} />}
            {type === SelectType.Node && <ConfigNode id={id} />}
            {type === SelectType.Edge && <ConfigEdge id={id} />}
        </div>
    );
});
export { ConfigPanel };
