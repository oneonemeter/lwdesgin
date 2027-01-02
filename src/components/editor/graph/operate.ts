import EditorGraph from ".";
import { Node, EdgeView, Edge, Cell, Graph } from "@antv/x6";
import { Command } from "/@/common/constants";
import dayjs from "dayjs";
import { wrapGroupComponentChild } from "/@/utils";
import {
    BorderLeftOutlined,
    BorderRightOutlined,
    BorderTopOutlined,
    BorderBottomOutlined,
    BorderVerticleOutlined,
    BorderHorizontalOutlined,
    BorderInnerOutlined,
} from "@ant-design/icons";
import { message } from "antd";
import { translate } from "/@/utils/translate";
import { openGridAlignDialog } from "./GridAlignDialog";
import {
    copyGraphImage,
    createCopyImagePlan,
    normalizePageBounds,
} from "./copyImage";
import { exportGraphImagePng } from "/@/utils/imageProject";
import { openExportImageDialog } from "./ExportImageDialog";
import { edgeDefaultOptions } from "/@/options/edgeOptions";
export const aligns: unknown[][] = [
    ["align-left", "editor.align.left", BorderLeftOutlined],
    ["align-right", "editor.align.right", BorderRightOutlined],
    ["align-top", "editor.align.top", BorderTopOutlined],
    ["align-down", "editor.align.down", BorderBottomOutlined],
    ["align-horizontal-average", "editor.align.horizontalAverage", BorderVerticleOutlined],
    ["align-vertical-average", "editor.align.verticalAverage", BorderHorizontalOutlined],
    ["align-horizontalAndvertical-average", "editor.align.grid", BorderInnerOutlined],
];

const arrHas = (arr: unknown[][], name) => {
    for (let i = 0; i < arr.length; i++) {
        if (arr[i].includes(name)) return true;
    }
    return false;
};
/**
 * 画布命令处理：复制粘贴、对齐、锁定、撤销重做等。
 */
class Operate {
    private static instance: Operate;
    private constructor() {}

    static getInstance(): Operate {
        if (this.instance == null) {
            this.instance = new Operate();
        }
        return this.instance;
    }

    copyImage = () => {
        const graph = EditorGraph.graph;
        if (!graph) return false;
        const resolution = EditorGraph.appConfig?.resolution;
        const pageBounds = normalizePageBounds(
            Number(resolution?.width),
            Number(resolution?.height)
        );
        const plan = createCopyImagePlan(graph, pageBounds);
        if (!plan) {
            message.warning(translate("editor.copyImage.empty"));
            return false;
        }
        const key = "lw-copy-image";
        message.loading({
            content: translate("editor.copyImage.copying"),
            key,
            duration: 0,
        });
        copyGraphImage(graph, plan)
            .then((result) => {
                message.success({
                    content: translate(
                        result === "copied"
                            ? "editor.copyImage.copied"
                            : "editor.copyImage.downloaded"
                    ),
                    key,
                    duration: 2.5,
                });
            })
            .catch((error) => {
                console.error("Copy image failed:", error);
                message.error({
                    content: translate("editor.copyImage.failed"),
                    key,
                    duration: 3,
                });
            });
        return false;
    };
    exportImage = async () => {
        const graph = EditorGraph.graph;
        const appConfig = EditorGraph.appConfig;
        if (!graph || !appConfig) return false;
        const page = appConfig.pages?.[EditorGraph.pageIndex ?? 0];
        if (page) {
            page.pageData = graph.toJSON();
        }
        const resolution = appConfig.resolution;
        const pageBounds = normalizePageBounds(
            Number(resolution?.width),
            Number(resolution?.height)
        );
        // 导出图片始终输出整页组件，不受当前选区影响
        const plan = createCopyImagePlan(graph, pageBounds, undefined, {
            ignoreSelection: true,
        });
        if (!plan) {
            message.warning(translate("editor.exportImage.empty"));
            return false;
        }
        const options = await openExportImageDialog({
            name: appConfig.title || "lwdesgin",
            baseWidth: plan.area.width,
            baseHeight: plan.area.height,
        });
        if (!options) return false;
        const key = "lw-export-image";
        message.loading({
            content: translate("editor.exportImage.exporting"),
            key,
            duration: 0,
        });
        exportGraphImagePng(graph, plan, appConfig, options)
            .then((fileName) => {
                message.success({
                    content: translate("shell.project.exportImageSuccess", {
                        name: fileName,
                    }),
                    key,
                    duration: 2.5,
                });
            })
            .catch((error) => {
                console.error("Export image failed:", error);
                message.error({
                    content: translate("editor.exportImage.failed"),
                    key,
                    duration: 3,
                });
            });
        return false;
    };
    copy = () => {
        const cells = EditorGraph.graph.getSelectedCells();
        const childIds = new Set();
        cells.forEach((cell) => {
            const childs = cell.getChildren();
            if (childs) {
                childs.forEach((child) => {
                    childIds.add(child.id);
                });
            }
        });
        if (cells.length == 1) {
            EditorGraph.graph.copy(
                cells.filter((cell) => !childIds.has(cell.id))
            );
        } else if (cells.length > 1) {
            EditorGraph.graph.copy(
                cells.filter(
                    (cell) =>
                        !childIds.has(cell.id) &&
                        !(cell.data?.moveable == false)
                )
            );
        } else {
            EditorGraph.graph.cleanClipboard();
        }

        return false;
    };

    lock = (value) => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            cells.forEach((cell) => {
                if(cell?.data?.cellName){
                    const newData = { ...cell.data };
                    newData.moveable = value;
                    cell.setData(newData);
                    cell.data.moveable = value;
                }
            });
        }
        return false;
    };

    cut = () => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            EditorGraph.graph.cut(cells);
        }
        return false;
    };

    remove = () => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            wrapGroupComponentChild(cells);
            EditorGraph.graph.removeCells(cells);
        }
        return false;
    };

    clear = () => {
        const cells = EditorGraph.graph.getCells();
        if (cells.length) {
            wrapGroupComponentChild(cells);
        }
        EditorGraph.graph.clearCells();
    };

    EnableNodeMove = (ismove: boolean) => {
        const cells = EditorGraph.graph.getCells();
        cells.forEach((cell) => {
            cell.data.moveable = ismove;
        });
    };

    //自定义图形-start
    private static customSession: { stop: () => void } | null = null;

    /** 退出当前自定义图形绘制模式（切换页面或重新绑定画布事件时调用）。 */
    public static stopCustom() {
        this.customSession?.stop();
    }

    /**
     * 自定义图形（折线/多边形）绘制模式。
     *
     * - 点击画布空白处开始一条折线，移动鼠标预览；
     * - 左键点击画布、当前折线或节点可不断添加折点（Ctrl 垂直 / Shift 水平），
     *   折点数量不设上限，可画三角形、四边形等任意多边形；
     * - 双击或右键结束当前图形并退出绘制模式，需要再画时重新点击工具栏按钮；
     * - Esc 取消当前图形并退出绘制模式。
     */
    public static Custom(
        color: string,
        callBack?: () => void,
        _typeNum: number = 1
    ): { stop: () => void } {
        const graph = EditorGraph.graph;
        const container = graph?.container as HTMLElement | null;
        if (!graph || !container) {
            callBack?.();
            return { stop: () => {} };
        }

        // 同一时间只保留一个绘制会话，避免事件被重复绑定
        this.customSession?.stop();

        let active = true;
        let drawing = false;
        let edge: Edge | null = null;
        let anchor = { x: 0, y: 0 };
        let batchActive = false;

        const removeMoveListener = () => {
            container.removeEventListener("mousemove", onMouseMove);
        };

        const stopBatch = () => {
            if (!batchActive) return;
            batchActive = false;
            graph.stopBatch("customGraph");
        };

        // X6 的点击事件回调字段为 { e, x, y, cell, view }，统一从原始鼠标事件取画布坐标，
        // 保证添加的折点与预览线终点一致。
        const pointFromArgs = (args: LooseObject): { x: number; y: number } | null => {
            const e = args?.e as MouseEvent | undefined;
            if (
                e &&
                typeof e.clientX === "number" &&
                typeof e.clientY === "number"
            ) {
                return graph.clientToLocal(e.clientX, e.clientY);
            }
            if (typeof args?.x === "number" && typeof args?.y === "number") {
                return { x: args.x, y: args.y };
            }
            return null;
        };

        const onMouseMove = (e: MouseEvent) => {
            if (!drawing || !edge) return;
            const pos = graph.clientToLocal(e.clientX, e.clientY);
            if (e.ctrlKey) {
                // 按 Ctrl 画垂直线
                pos.x = anchor.x;
            } else if (e.shiftKey) {
                // 按 Shift 画水平线
                pos.y = anchor.y;
            }
            edge.setTarget(pos);
        };

        const addVertex = (point: { x: number; y: number }) => {
            if (!drawing || !edge) return;
            // 与上一个固定点重合时忽略，避免产生重复顶点
            if (
                Math.abs(point.x - anchor.x) < 1 &&
                Math.abs(point.y - anchor.y) < 1
            ) {
                return;
            }
            anchor = { x: point.x, y: point.y };
            edge.appendVertex(anchor);
            edge.setTarget(anchor);
        };

        const startPolyline = (point: { x: number; y: number }) => {
            anchor = { x: point.x, y: point.y };
            if (!batchActive) {
                batchActive = true;
                graph.startBatch("customGraph");
            }
            edge = graph.addEdge({
                source: anchor,
                target: anchor,
                attrs: {
                    line: {
                        targetMarker: "",
                        stroke: color,
                        strokeWidth: edgeDefaultOptions.strokeWidth,
                    },
                    custom: true,
                },
                router: { name: "" },
            });
            drawing = true;
            container.addEventListener("mousemove", onMouseMove);
        };

        const finishPolyline = (keep: boolean) => {
            if (!drawing) return;
            drawing = false;
            removeMoveListener();
            const currentEdge = edge;
            edge = null;
            if (currentEdge) {
                if (!keep) {
                    currentEdge.remove();
                } else {
                    const vertices = currentEdge.getVertices();
                    const source = currentEdge.getSourcePoint();
                    const target = currentEdge.getTargetPoint();
                    // 没有拖动也没有折点的单击不生成图形
                    const degenerate =
                        vertices.length === 0 &&
                        Math.abs(source.x - target.x) < 1 &&
                        Math.abs(source.y - target.y) < 1;
                    if (degenerate) {
                        currentEdge.remove();
                    } else {
                        // 去掉与终点重合的最后一个折点，避免路径末尾多出一段零长度线段
                        const last = vertices[vertices.length - 1];
                        if (
                            last &&
                            Math.abs(last.x - target.x) < 1 &&
                            Math.abs(last.y - target.y) < 1
                        ) {
                            currentEdge.setVertices(vertices.slice(0, -1));
                        }
                    }
                }
            }
            stopBatch();
        };

        // 一次激活只画一个图形：结束后退出绘制模式，需要再画时重新点击工具栏按钮。
        const finishAndExit = (keep: boolean) => {
            finishPolyline(keep);
            session.stop();
        };

        const onBlankClick = (args: LooseObject) => {
            if (drawing) return;
            const point = pointFromArgs(args);
            if (!point) return;
            startPolyline(point);
        };

        // 绘制过程中用容器原生 capture 事件添加折点：X6 在节点/边/magnet 上处理鼠标事件时
        // 可能阻止冒泡，用捕获阶段可保证点击任意位置（空白、预览线、节点、已有图形）都不漏点。
        const onContainerMouseDown = (e: MouseEvent) => {
            if (!active || e.button !== 0 || !drawing) return;
            // 绘制中双击/点击不应触发节点的选中、拖动或连线，避免打断绘制
            e.stopImmediatePropagation();
        };

        const onContainerClick = (e: MouseEvent) => {
            if (!active || e.button !== 0 || !drawing) return;
            // 阻止 X6 把这次点击当作节点/边的选择操作
            e.stopPropagation();
            addVertex(graph.clientToLocal(e.clientX, e.clientY));
        };

        const onContainerDblClick = (e: MouseEvent) => {
            if (!active || e.button !== 0 || !drawing) return;
            e.preventDefault();
            e.stopPropagation();
            finishAndExit(true);
        };

        const onContextMenu = (e: MouseEvent) => {
            if (!active) return;
            // 绘制模式下屏蔽右键菜单：右键直接结束当前图形并退出绘制模式
            e.preventDefault();
            e.stopPropagation();
            finishAndExit(true);
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (!active || e.key !== "Escape") return;
            if (drawing) {
                finishPolyline(false);
            }
            session.stop();
        };

        const onEdgeRemoved = ({ cell }: LooseObject) => {
            if (!drawing || !edge || cell !== edge) return;
            // 正在画的线被外部删除（Delete / 清空 / 撤销等）
            drawing = false;
            edge = null;
            removeMoveListener();
            stopBatch();
        };

        const session: { stop: () => void } = {
            stop: () => {
                if (!active) return;
                if (drawing) {
                    finishPolyline(false);
                }
                active = false;
                graph.off("blank:click", onBlankClick);
                graph.off("edge:removed", onEdgeRemoved);
                container.removeEventListener(
                    "mousedown",
                    onContainerMouseDown,
                    true
                );
                container.removeEventListener("click", onContainerClick, true);
                container.removeEventListener(
                    "dblclick",
                    onContainerDblClick,
                    true
                );
                container.removeEventListener(
                    "contextmenu",
                    onContextMenu,
                    true
                );
                window.removeEventListener("keydown", onKeyDown, true);
                graph.enableRubberband?.();
                if (Operate.customSession === session) {
                    Operate.customSession = null;
                }
                callBack?.();
            },
        };

        this.customSession = session;

        graph.on("blank:click", onBlankClick);
        graph.on("edge:removed", onEdgeRemoved);
        container.addEventListener("mousedown", onContainerMouseDown, true);
        container.addEventListener("click", onContainerClick, true);
        container.addEventListener("dblclick", onContainerDblClick, true);
        container.addEventListener("contextmenu", onContextMenu, true);
        window.addEventListener("keydown", onKeyDown, true);
        // 绘制时关闭框选，避免拖动鼠标预览折线时出现选框
        graph.disableRubberband?.();

        return session;
    }

    paste = () => {
        if (!EditorGraph.graph.isClipboardEmpty()) {
            const cells = EditorGraph.graph.paste({ offset: 32 });
            EditorGraph.graph.cleanSelection();
            EditorGraph.graph.select(cells);
        }
        return false;
    };

    toFront = () => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            cells.forEach((cell) => {
                cell.toFront();
            });
        }
    };

    toBack = () => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            cells.forEach((cell) => {
                cell.toBack();
            });
        }
    };

    upMove = (key?: boolean) => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            cells.forEach((cell) => {
                if (
                    cell.isNode() &&
                    (cell?.data
                        ? cell!.data?.moveable == true ||
                          cell!.data?.moveable == undefined
                        : true)
                ) {
                    const node = cell as Node;
                    const position = node.position();
                    if (key) {
                        node.position(position.x, position.y - 10);
                    } else {
                        node.position(position.x, position.y - 1);
                    }
                    const childs = cell.getChildren();
                    if (childs?.length) {
                        childs.forEach((child) => {
                            const node = child as Node;
                            const position = node.position();
                            if (key) node.position(position.x, position.y - 10);
                            else node.position(position.x, position.y - 1);
                        });
                    }
                }
            });
        }
    };

    downMove = (key?: boolean) => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            cells.forEach((cell) => {
                if (
                    cell.isNode() &&
                    (cell?.data
                        ? cell!.data?.moveable == true ||
                          cell!.data?.moveable == undefined
                        : true)
                ) {
                    const node = cell as Node;
                    const position = node.position();
                    if (key) node.position(position.x, position.y + 10);
                    else node.position(position.x, position.y + 1);
                    const childs = cell.getChildren();
                    if (childs?.length) {
                        childs.forEach((child) => {
                            const node = child as Node;
                            const position = node.position();
                            if (key) node.position(position.x, position.y + 10);
                            else node.position(position.x, position.y + 1);
                        });
                    }
                }
            });
        }
    };

    LeftMove = (key?: boolean) => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            cells.forEach((cell) => {
                if (
                    cell.isNode() &&
                    (cell?.data
                        ? cell!.data?.moveable == true ||
                          cell!.data?.moveable == undefined
                        : true)
                ) {
                    const node = cell as Node;
                    const position = node.position();
                    if (key) node.position(position.x - 10, position.y);
                    else node.position(position.x - 1, position.y);
                    const childs = cell.getChildren();
                    if (childs?.length) {
                        childs.forEach((child) => {
                            const node = child as Node;
                            const position = node.position();
                            if (key) node.position(position.x - 10, position.y);
                            else node.position(position.x - 1, position.y);
                        });
                    }
                }
            });
        }
    };

    rightMove = (key?: boolean) => {
        const cells = EditorGraph.graph.getSelectedCells();
        if (cells.length) {
            cells.forEach((cell) => {
                if (
                    cell.isNode() &&
                    (cell?.data
                        ? cell!.data?.moveable == true ||
                          cell!.data?.moveable == undefined
                        : true)
                ) {
                    const node = cell as Node;
                    const position = node.position();
                    if (key) node.position(position.x + 10, position.y);
                    else node.position(position.x + 1, position.y);
                    const childs = cell.getChildren();
                    if (childs?.length) {
                        childs.forEach((child) => {
                            const node = child as Node;
                            const position = node.position();
                            if (key) node.position(position.x + 10, position.y);
                            else node.position(position.x + 1, position.y);
                        });
                    }
                }
            });
        }
    };

    selectAll = () => {
        EditorGraph.graph.getCells().forEach((cell) => {
            EditorGraph.graph.select(cell);
        });
    };

    save = () => {};
    filterEdge(cells: Cell[]): Node[] {
        return cells.filter((cell) => cell.isNode()) as Node[];
    }
    filterChildNode(nodes: Node[]) {
        const childIds = new Set<string>();
        nodes.forEach((node) => {
            const childs = node.getChildren();
            if (childs) {
                childs.forEach((child) => {
                    childIds.add(child.id);
                });
            }
        });
        return nodes.filter((node) => !childIds.has(node.id));
    }
    syncChildPosition(node: Node, offsetx: number, offsety: number) {
        const childs = node.getChildren();
        childs?.forEach((child) => {
            if (child.isNode()) {
                const { x, y } = child.position();
                child.position(offsetx + x, offsety + y);
            }
        });
    }
    getFileName(subfix: string) {
        return (
            EditorGraph.appConfig.title +
            dayjs().format("YYYYMMDDHHmmss") +
            subfix
        );
    }
    getNodeMinx(cells) {
        let minx;
        cells.forEach((cell) => {
            if (cell?.isNode()) {
                const { x, y } = cell.position();
                if (minx == null || minx > x) {
                    minx = x;
                }
            }
        });
        return minx;
    }
    getNodeMaxx(cells) {
        let maxx;
        cells.forEach((cell) => {
            if (cell?.isNode()) {
                const { x } = cell.position();
                const { width } = cell.size();
                if (maxx == null || maxx < x + width) {
                    maxx = x + width;
                }
            }
        });
        return maxx;
    }
    getNodeMiny(cells) {
        let miny;
        cells.forEach((cell) => {
            if (cell?.isNode()) {
                const { y } = cell.position();
                if (miny == null || miny > y) {
                    miny = y;
                }
            }
        });
        return miny;
    }
    getNodeMaxy(cells) {
        let maxy;
        cells.forEach((cell) => {
            if (cell?.isNode()) {
                const { y } = cell.position();
                const { height } = cell.size();
                if (maxy == null || maxy < y + height) {
                    maxy = y + height;
                }
            }
        });
        return maxy;
    }
    getNodesMPosition(nodes: Node[]) {
        const xArr: number[] = [];
        const yArr: number[] = [];

        nodes.forEach((cell) => {
            const { x, y } = cell.position();

            xArr.push(x);
            yArr.push(y);
        });
        const minx = Math.min(...xArr);
        const miny = Math.min(...yArr);
        const maxx = Math.max(...xArr);
        const maxy = Math.max(...yArr);
        return {
            minx,
            miny,
            maxx,
            maxy,
        };
    }

    alignLeft(nodes: Node[]) {
        EditorGraph.graph.startBatch("alignLeft");
        const minx = this.getNodeMinx(nodes);
        nodes.forEach((node) => {
            const { x, y } = node.position();
            node.position(minx, y);
            this.syncChildPosition(node, minx - x, 0);
        });
        EditorGraph.graph.stopBatch("alignLeft");
    }
    alignRight(nodes: Node[]) {
        EditorGraph.graph.startBatch("alignRight");
        const maxx = this.getNodeMaxx(nodes);
        nodes.forEach((node) => {
            const { x, y } = node.position();
            const { width } = node.size();
            node.position(maxx - width, y);
            this.syncChildPosition(node, maxx - width - x, 0);
        });
        EditorGraph.graph.stopBatch("alignRight");
    }
    alignTop(nodes: Node[]) {
        EditorGraph.graph.startBatch("alignTop");
        const miny = this.getNodeMiny(nodes);
        nodes.forEach((node) => {
            const { x, y } = node.position();
            node.position(x, miny);
            this.syncChildPosition(node, 0, miny - y);
        });
        EditorGraph.graph.stopBatch("alignTop");
    }
    alignDown(nodes: Node[]) {
        EditorGraph.graph.startBatch("alignDown");
        const maxy = this.getNodeMaxy(nodes);
        nodes.forEach((node) => {
            const { x, y } = node.position();
            const { height } = node.size();
            node.position(x, maxy - height);
            this.syncChildPosition(node, 0, maxy - height - y);
        });
        EditorGraph.graph.stopBatch("alignDown");
    }
    alignHorizontalAverage(nodes: Node[]) {
        EditorGraph.graph.startBatch("alignHorizontalAverage");
        const { minx, maxx } = this.getNodesMPosition(nodes);
        let removeMin = false,
            removeMax = false;
        const filterNodes: Node[] = [];
        for (let i = 0; i < nodes.length; i++) {
            const { x } = nodes[i].position();
            if (x == minx && removeMin == false) {
                removeMin = true;
                continue;
            }
            if (x == maxx && removeMax == false) {
                removeMax = true;
                continue;
            }
            filterNodes.push(nodes[i]);
        }
        filterNodes.sort((a, b) => a.position().x - b.position().x);
        const aver = (maxx - minx) / (filterNodes.length + 1);
        filterNodes.forEach((node, index) => {
            const { x, y } = node.position();
            node.position(minx + (index + 1) * aver, y);
            this.syncChildPosition(node, minx + (index + 1) * aver - x, 0);
        });
        EditorGraph.graph.stopBatch("alignHorizontalAverage");
    }
    alignVerticalAverage(nodes: Node[]) {
        EditorGraph.graph.startBatch("alignVerticalAverage");
        const { miny, maxy } = this.getNodesMPosition(nodes);
        let removeMin = false,
            removeMax = false;
        const filterNodes: Node[] = [];
        for (let i = 0; i < nodes.length; i++) {
            const { y } = nodes[i].position();
            if (y == miny && removeMin == false) {
                removeMin = true;
                continue;
            }
            if (y == maxy && removeMax == false) {
                removeMax = true;
                continue;
            }
            filterNodes.push(nodes[i]);
        }
        filterNodes.sort((a, b) => a.position().y - b.position().y);
        const aver = (maxy - miny) / (filterNodes.length + 1);
        filterNodes.forEach((node, index) => {
            const { x, y } = node.position();
            node.position(x, miny + (index + 1) * aver);
            this.syncChildPosition(node, 0, miny + (index + 1) * aver - y);
        });
        EditorGraph.graph.stopBatch("alignVerticalAverage");
    }
    async alignHorizontalAndVerticalAverage(nodes: Node[]) {
        if (nodes.length === 0) return;
        const result = await openGridAlignDialog();
        if (!result) return;
        const { row: rowMemo, col: colMemo } = result;
        EditorGraph.graph.startBatch(
            "alignHorizontalAndVerticalAverage"
        );
        try {
            const { minx, maxx, miny, maxy } =
                this.getNodesMPosition(nodes);
            const spaceX = colMemo == 1 ? 0 : (maxx - minx) / (colMemo - 1);
            const spaceY = rowMemo == 1 ? 0 : (maxy - miny) / (rowMemo - 1);

            nodes.forEach((node, index) => {
                //计算X
                const curCol = index % colMemo;
                const curx = curCol * spaceX + minx;
                const curRow = Math.floor(index / colMemo);
                const cury = curRow * spaceY + miny;
                const position = node?.position();
                node.position(curx, cury);
                if (node?.getChildren()) {
                    node.getChildren()?.forEach((child: LooseObject, index) => {
                        const childPosition = child.position();
                        const childNewX =
                            curx - (position.x - childPosition.x);
                        const childNewY =
                            cury - (position.y - childPosition.y);
                        child?.position(childNewX, childNewY);
                    });
                }
            });
        } finally {
            EditorGraph.graph.stopBatch(
                "alignHorizontalAndVerticalAverage"
            );
        }
    }
    handleAlign(action) {
        const selectedNodes = this.filterChildNode(
            this.filterEdge(EditorGraph.graph.getSelectedCells())
        );
        switch (action) {
            case "align-left":
                this.alignLeft(selectedNodes);
                break;
            case "align-right":
                this.alignRight(selectedNodes);
                break;
            case "align-top":
                this.alignTop(selectedNodes);
                break;
            case "align-down":
                this.alignDown(selectedNodes);
                break;
            case "align-horizontal-average":
                this.alignHorizontalAverage(selectedNodes);
                break;
            case "align-vertical-average":
                this.alignVerticalAverage(selectedNodes);
                break;
            case "align-horizontalAndvertical-average":
                this.alignHorizontalAndVerticalAverage(selectedNodes);
                break;
        }
    }
    handleClick = (name: string) => {
        if (arrHas(aligns, name)) {
            // console.log("handleClick", name);
            return this.handleAlign(name);
        }
        switch (name) {
            case Command.lock:
                this.lock(false);
                break;
            case Command.unlock:
                this.lock(true);
                break;
            case Command.Undo:
                EditorGraph.graph.undo();
                break;
            case Command.Redo:
                EditorGraph.graph.redo();
                break;
            case Command.Remove:
                this.remove();
                break;
            case Command.Clear:
                this.clear();
                break;
            case Command.SavePng:
                this.exportImage();
                break;
            case Command.Save:
                this.save();
                break;
            // case Command.Print:
            //     EditorGraph.graph.printPreview();
            //     break;
            case Command.Copy:
                this.copy();
                break;
            case Command.CopyImage:
                this.copyImage();
                break;
            case Command.Cut:
                this.cut();
                break;
            case Command.Paste:
                this.paste();
                break;
            case Command.UpMove:
                this.upMove();
                break;
            case Command.DownMove:
                this.downMove();
                break;
            case Command.LeftMove:
                this.LeftMove();
                break;
            case Command.RightMove:
                this.rightMove();
                break;
            case Command.UpQuickMove:
                this.upMove(true);
                break;
            case Command.DownQuickMove:
                this.downMove(true);
                break;
            case Command.RightQuickMove:
                this.rightMove(true);
                break;
            case Command.LeftQuickMove:
                this.LeftMove(true);
                break;
            case Command.SelectAll:
                this.selectAll();
                break;
            default:
                break;
        }
    };
}

export { Operate };
