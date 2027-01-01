import { Cell, Node, Graph } from "@antv/x6";

import { AppConfig } from "/@/options/appOptions";
import { defaulOptions } from "/@/options/graphOptions";
import {
    GraphEvent,
    GraphNodeEvent,
    GraphCellEvent,
    GraphEdgeEvent,
} from "/@/common/constants";
import { Operate } from "./operate";
import { BindKey, Command, ArrowKeys } from "/@/common/constants";
import { dbclickedit } from "../../../plugins/texteditor";
import {
    changeNodeDataEvent,
    signalEvent,
} from "../ConfigPanel/ConfigNode/event/eventMethod";
import { changeEdgeDataEvent } from "../ConfigPanel/ConfigEdge/eventMethod";
import StencilEx from "/@/plugins";
import intl from "react-intl-universal";
import { cloneDeep } from "lodash";
import {
    groupNodeAdded,
    groupNodeChangeRotate,
    groupNodeChangeSize,
} from "../Menu/groupEvent";
import {
    Clipboard,
    History,
    Keyboard,
    Selection,
    Snapline,
    Dnd,
    Transform,
    Scroller,
    Export,
    MiniMap,
} from "@antv/x6";
import { CLOUDCOMPONENT_GROUPCHILD } from "/@/common/constants";
import { setupConnectionPorts } from "./connectionPorts";
import { applyCssGrid } from "./gridBackground";
import { setupSelectionBehavior } from "./selectionBehavior";
import { setupEdgeDrag } from "./edgeDrag";
import { registerShadowFilters } from "/@/components/attrs/schema/shadowFilters";

registerShadowFilters();

/**
 * 设计器画布门面：创建 X6 Graph、绑定快捷键与节点事件。
 * 当前库按单实例使用，由 Designer 入口初始化。
 */
class EditorGraph {
    public static graph: Graph;
    public static appConfig: AppConfig;
    /** 当前画布加载的页面下标（切换页面时更新） */
    public static pageIndex = 0;
    public static width: number;
    public static height: number;
    public static stencilEx: StencilEx;
    public static minimap: MiniMap;
    private static connectionPortsCleanup: (() => void) | null = null;
    private static selectionBehaviorCleanup: (() => void) | null = null;
    private static edgeDragCleanup: (() => void) | null = null;

    /**
     * 根据工程配置创建画布并加载指定页。
     * 会启用历史、剪贴板、键盘、框选、对齐线、滚动与导出插件。
     */
    public static init(appConfig: AppConfig, index: number = 0): Graph {
        this.appConfig = appConfig;
        const options = defaulOptions; //画布赋值默认配置
        options.container = document.getElementById("container") as HTMLElement;
        // 关闭异步渲染：拖动/连线等交互帧同步提交，避免坐标更新晚一帧造成“粘手”
        options.async = false;
        // options.minimap = {
        //     enabled: true,
        //     container: document.getElementById("minimap") as HTMLElement,
        //     graphOptions: {
        //         async: true,
        //     },
        //     minScale: 0.2,
        //     maxScale: 10,
        //     width: 250,
        //     padding: 10,
        // };
        if (appConfig.pages.length <= index) {
            index = 0;
        }
        this.pageIndex = index;

        // 页面未单独配置 options 时复用工程配置
        if (appConfig.pages[index].options == null) {
            appConfig.pages[index].options = cloneDeep(appConfig.options);
        }
        const configOptions = appConfig.pages[index].options || options;
        options.grid.size = configOptions?.grid?.size || options.grid.size;
        if (options.grid.visible == undefined) {
            options.grid.visible = true;
        }
        options.grid.visible =
            configOptions?.grid?.visible && options.grid.visible; //背景网格
        options.scroller.pageWidth = appConfig.resolution.width;
        options.scroller.pageHeight = appConfig.resolution.height;
        options.scroller.background.size = {
            height: appConfig.resolution.height,
            width: appConfig.resolution.width,
        };
        options.autoResize = true;
        options.translating.restrict = true;
        // X6 3 默认开启平移，与 Scroller/框选冲突，这里关闭
        options.panning = false;
        dbclickedit();
        this.graph = new Graph(options);
        // 网格改为纯 CSS 渐变背景，避免缩放/平移时反复序列化 SVG pattern
        applyCssGrid(this.graph);
        if (
            appConfig.pages != null &&
            appConfig.pages.length > 0 &&
            appConfig.pages[index].pageData != null
        ) {
            this.graph.fromJSON(appConfig.pages[index].pageData);
            this.graph.getCells().forEach((cell, index) => {
                if (cell.data != null && cell.data.cellName == null) {
                    cell.data.cellName = `${intl.get("general.node")}${
                        index + 1
                    }`;
                }
            });
        }
        // console.log(options);
        // console.log(this.graph.options )
        //开启撤销回退功能
        this.graph.use(
            new History({
                enabled: true,
            })
        );
        //开启复制粘贴功能
        this.graph.use(
            new Clipboard({
                enabled: true,
            })
        );
        //开启绑定键盘事件功能
        this.graph.use(
            new Keyboard({
                enabled: true,
            })
        );
        // this.graph.use( new MiniMap({
        //     container: document.getElementById("minimap") ?? undefined,
        // }),);
        //开启对齐线
        this.graph.use(
            new Snapline({
                enabled: true,
            })
        );
        //开启滚动功能
        this.graph.use(
            new Scroller({
                ...options.scroller,
                // padding:{
                //     left:260,
                //     top:102,
                // },
                // pageVisible: true, //是否分页
                // pageBreak: true, //是否显示分页符
                // autoResize: true,
                pageVisible: true, //是否分页
                pageBreak: true, //是否显示分页符
                autoResize: false,
                enabled: true,
            })
        );

        //开启多选组件功能（参照 draw.io：框选与包围盒相交即可选中，边也支持框选）
        this.graph.use(
            new Selection({
                enabled: true,
                multiple: true,
                rubberband: true,
                rubberNode: true,
                rubberEdge: true,
                strict: false,
                movable: true,
                showNodeSelectionBox: true,
                // 选中边时用端点箭头工具重连（draw.io 风格），不显示会遮挡交互的整边选中框
                showEdgeSelectionBox: false,
                // 拖动多个节点时临时将连线降级为直线路由，松手后恢复，降低大量连线重算开销
                movingRouterFallback: "normal",
                // 单选节点时选中框不拦截事件，保证节点内容可直接点击/输入；
                // 多选时由选中框接管拖拽，走 Selection 的 rAF 合批位移，拖动大量组件更顺滑
                pointerEvents: (cells) =>
                    cells.length > 1 ? "auto" : "none",
            })
        );
        //开启自定义组件大小框
        this.graph.use(
            new Transform({
                resizing: {
                    enabled: (node) => {
                        const nodeData = node.getData();
                        let isGroup = false;
                        if (
                            nodeData &&
                            nodeData[CLOUDCOMPONENT_GROUPCHILD] === true
                        ) {
                            isGroup = true;
                        }
                        if (
                            !(node?.data
                                ? node.data?.moveable == true ||
                                  node.data?.moveable == undefined
                                : true)
                        ) {
                            isGroup = true;
                        }
                        return !isGroup;
                    },
                    minWidth: 0,
                    minHeight: 0,
                    maxWidth: Number.MAX_SAFE_INTEGER,
                    maxHeight: Number.MAX_SAFE_INTEGER,
                    orthogonal: false,
                    autoScroll: true,
                    //new add
                    restrict: true,
                    preserveAspectRatio: false,
                    allowReverse: false,
                },
                rotating: true,
            })
        );
        const dnd = new Dnd({
            target: this.graph,
        });

        const minimapEl = document.getElementById("minimap");
        if (minimapEl) {
            this.minimap = new MiniMap({
                container: minimapEl,
                width: 300,
                height: 200,
            });
            this.graph.use(this.minimap);
        }

        this.graph.use(new Export());

        return this.graph;
    }

    public static bindEvent() {
        const operate = Operate.getInstance();
        const container = document.getElementById("container");
        this.connectionPortsCleanup?.();
        this.connectionPortsCleanup = setupConnectionPorts(this.graph);
        this.selectionBehaviorCleanup?.();
        this.selectionBehaviorCleanup = setupSelectionBehavior(this.graph);
        this.edgeDragCleanup?.();
        this.edgeDragCleanup = setupEdgeDrag(this.graph);

        document.onmousedown = (e) => {
            this.hidenMenu();
        };

        const pannel = document.getElementById("pannel");
        const { upKey, downKey, leftKey, rightKey } = ArrowKeys;
        if (pannel != null) {
            pannel.onkeydown = (e) => {
                if (
                    e.key === upKey ||
                    e.key === downKey ||
                    e.key === leftKey ||
                    e.key === rightKey ||
                    (e.ctrlKey == true && e.key === "a")
                ) {
                    e.preventDefault();
                }
            };
        }

        if (container != null) {
            // this.graph.on(
            //     GraphNodeEvent.onMouseEnter,
            //     FunctionExt.debounce((nodeView) => {
            //         let element = container.querySelector(
            //             `[data-cell-id=\"${nodeView.cell.id}\"]`
            //         );
            //         if (element != null) {
            //             const ports = element.querySelectorAll(
            //                 ".x6-port-body"
            //             ) as NodeListOf<SVGAElement>;
            //             this.showPorts(ports, true);
            //         }
            //     }),
            //     500
            // );
            // this.graph.on(GraphNodeEvent.onMouseLeave, (nodeView) => {
            //     let element = container.querySelector(
            //         `[data-cell-id=\"${nodeView.cell.id}\"]`
            //     );
            //     if (element != null) {
            //         const ports = element.querySelectorAll(
            //             ".x6-port-body"
            //         ) as NodeListOf<SVGAElement>;
            //         this.showPorts(ports, false);
            //     }
            // });

            this.graph.on(GraphNodeEvent.onDoubleClick, (args) => {
                const oldText = args.cell.attr("text/textWrap/text") as string;

                const elem = args.view.container.querySelector(
                    ".x6-edit-text"
                ) as HTMLElement;

                if (elem == null) {
                    return;
                }
                args.cell.attr("text/style/display", "none");
                if (elem) {
                    elem.style.display = "";
                    elem.contentEditable = "true";
                    elem.innerText = oldText;
                    elem.focus();
                }
                const onBlur = () => {
                    args.cell.attr("text/textWrap/text", elem.innerText);
                    args.cell.attr("text/style/display", "");
                    elem.style.display = "none";
                    elem.contentEditable = "false";
                };
                elem.addEventListener("blur", () => {
                    onBlur();
                    elem.removeEventListener("blur", onBlur);
                });
            });

            signalEvent(this.graph);
            changeNodeDataEvent(this.graph);
            changeEdgeDataEvent(this.graph);

            this.graph.on(GraphCellEvent.onDoubleClick, ({ cell, e }: LooseObject) => {
                const p = this.graph.clientToGraph(e.clientX, e.clientY);
                if (cell.store.data.data && cell.store.data.data.editable) {
                    cell.addTools([
                        {
                            name: "editableCell",
                            args: {
                                x: p.x,
                                y: p.y,
                            },
                        },
                    ]);
                }
            });
            /*防止偏移*/
            this.graph.on("node:mouseenter", ({ cell, e }: LooseObject) => {
                const p = this.graph.clientToGraph(e.clientX, e.clientY);
                if (this.graph.getSelectedCellCount() > 1) {
                    this.graph.disableSnapline();
                } else {
                    this.graph.enableSnapline();
                }
            });
            this.graph.on("node:mouseleave", ({ cell, e }) => {
                this.graph.enableSnapline();
                // 正在编辑基础图形文字时，编辑框挂在 body 上，鼠标移入编辑框
                // 会触发 node:mouseleave；此时不能把工具移除。
                const editing = document.querySelector(
                    ".lw-editable-cell-editor"
                ) as HTMLElement | null;
                if (editing?.dataset.cellId === cell.id) {
                    return;
                }
                cell.removeTools();
            });

            groupNodeAdded(this.graph);
            groupNodeChangeSize(this.graph);
            groupNodeChangeRotate(this.graph);
        }

        this.graph.bindKey(BindKey.Up, (e) => {
            operate.handleClick(Command.UpMove);
        });
        this.graph.bindKey("Ctrl+Up", (e) => {
            operate.handleClick(Command.UpQuickMove);
        });
        //    this.graph.bindKey(BindKey.Shift,(e) =>{
        //     //    this.graph.enablePanning();
        //     //   this.graph.enablePanning();
        //     //    this.graph.disableRubberband();
        //     //    this.graph.lockScroller();
        //     this.graph.enableSelection();
        //    })
        //     this.graph.bindKey(BindKey.Shift,(e) =>{
        //        // this.graph.disablePanning();
        //       //  this.graph.enableRubberband();
        //       this.graph.disableSelection();
        //     },'keyup')
        this.graph.bindKey(BindKey.Down, (e) => {
            operate.handleClick(Command.DownMove);
        });
        this.graph.bindKey("Ctrl+Down", (e) => {
            operate.handleClick(Command.DownQuickMove);
        });
        this.graph.bindKey(BindKey.Left, (e) => {
            operate.handleClick(Command.LeftMove);
        });
        this.graph.bindKey("Ctrl+Left", (e) => {
            operate.handleClick(Command.LeftQuickMove);
        });
        this.graph.bindKey(BindKey.Right, (e) => {
            operate.handleClick(Command.RightMove);
        });
        this.graph.bindKey("Ctrl+Right", (e) => {
            operate.handleClick(Command.RightQuickMove);
        });
        this.graph.bindKey(BindKey.Redo, () =>
            operate.handleClick(Command.Redo)
        );
        this.graph.bindKey(BindKey.Undo, () =>
            operate.handleClick(Command.Undo)
        );

        this.graph.bindKey(BindKey.Copy, () =>
            operate.handleClick(Command.Copy)
        );

        this.graph.bindKey(BindKey.Cut, () => operate.handleClick(Command.Cut));

        this.graph.bindKey(BindKey.Paste, () =>
            operate.handleClick(Command.Paste)
        );

        this.graph.bindKey(BindKey.SavePng, () =>
            operate.handleClick(Command.SavePng)
        );
        this.graph.bindKey(BindKey.Print, () =>
            operate.handleClick(Command.Print)
        );

        this.graph.bindKey(BindKey.ToFront, () =>
            operate.handleClick(Command.ToFront)
        );
        this.graph.bindKey(BindKey.ToBack, () =>
            operate.handleClick(Command.ToBack)
        );

        this.graph.bindKey(BindKey.Remove, () =>
            operate.handleClick(Command.Remove)
        );
        this.graph.bindKey(BindKey.Remove2, () =>
            operate.handleClick(Command.Remove)
        );
        this.graph.bindKey(BindKey.Clear, () =>
            operate.handleClick(Command.Clear)
        );
        this.graph.bindKey(BindKey.SelectAll, () => {
            operate.handleClick(Command.SelectAll);
        });
    }

    //test-start

    //test-end

    public static showMenu(x: number, y: number, zindex: number = 1) {
        const menu = document.getElementById("menu");
        const clickX = x;
        let clickY = y; //事件发生时鼠标的Y坐标

        const screenH = window.innerHeight;

        if (menu != null) {
            menu.onmousedown = (e) => {
                //防止docment点击事件导致菜单关闭而无法直接执行菜单事件
                e.stopPropagation();
            };
            menu.setAttribute(
                "style",
                `display:block;left:${clickX}px;top:${clickY}px;position:absolute;z-index:${
                    zindex + 1
                }`
            );

            const rootH = menu.offsetHeight;
            const bottom = screenH - clickY < rootH;

            if (bottom) {
                clickY = clickY - rootH - 15;
            }

            if (bottom) {
                menu.setAttribute(
                    "style",
                    `display:block;left:${clickX}px;top:${clickY}px;position:absolute;z-index:${
                        zindex + 1
                    }`
                );
            }
        }
    }

    public static hidenMenu() {
        const menu = document.getElementById("menu");
        if (menu != null && menu.style.display != "none") {
            menu.setAttribute("style", "display:none");
        }
    }

    public static unbindEvent() {
        document.onmousedown = () => {};
        Operate.stopCustom();
        this.connectionPortsCleanup?.();
        this.connectionPortsCleanup = null;
        this.selectionBehaviorCleanup?.();
        this.selectionBehaviorCleanup = null;
        this.edgeDragCleanup?.();
        this.edgeDragCleanup = null;
        if (!this.graph) {
            return;
        }

        this.graph.unbindKey?.(BindKey.Clear);
        this.graph.unbindKey?.(BindKey.Remove);
        this.graph.unbindKey?.(BindKey.Remove2);
        this.graph.unbindKey?.(BindKey.Undo);
        this.graph.unbindKey?.(BindKey.Redo);
        this.graph.unbindKey?.(BindKey.Cut);
        this.graph.unbindKey?.(BindKey.Copy);
        this.graph.unbindKey?.(BindKey.Save);
        this.graph.unbindKey?.(BindKey.SavePng);
        this.graph.unbindKey?.(BindKey.Up);
        this.graph.unbindKey?.("Shift+Up");
        this.graph.unbindKey?.("Shift+Down");
        this.graph.unbindKey?.("Shift+Left");
        this.graph.unbindKey?.("Shift+Right");
        this.graph.unbindKey?.(BindKey.Down);
        this.graph.unbindKey?.(BindKey.Left);
        this.graph.unbindKey?.(BindKey.Right);
        this.graph.unbindKey?.(BindKey.Print);
        this.graph.unbindKey?.(BindKey.ToFront);
        this.graph.unbindKey?.(BindKey.ToBack);
        this.graph.unbindKey?.(BindKey.Shift);
        this.graph.unbindKey?.(BindKey.SelectAll);
        // this.graph.off(GraphNodeEvent.onMouseEnter);
        // this.graph.off(GraphNodeEvent.onMouseLeave);
        this.graph.off(GraphNodeEvent.onDoubleClick);
        this.graph.off(GraphNodeEvent.onContextMenu);
        this.graph.off(GraphNodeEvent.onClick);
        this.graph.off(GraphNodeEvent.onChangeData);

        this.graph.off(GraphNodeEvent.onMouseEnter);
        this.graph.off(GraphNodeEvent.onMouseLeave);

        this.graph.off(GraphCellEvent.onDoubleClick);
        this.graph.off(GraphCellEvent.transitionComplete);

        this.graph.off(GraphEvent.onContextMenu);
        this.graph.off(GraphEdgeEvent.onChangeData);
        this.graph.off("signal");
        this.graph.off("node:added");
        this.graph.off("node:change:size");
        this.graph.off("edge:dblclick");
        this.graph.off("edge:mouseleave");
    }

    private static showPorts(ports: NodeListOf<SVGAElement>, show: boolean) {
        for (let i = 0, len = ports.length; i < len; i = i + 1) {
            ports[i].style.visibility = show ? "visible" : "hidden";
        }
    }
}

export default EditorGraph;
