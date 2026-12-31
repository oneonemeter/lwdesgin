import { useState, useEffect, useRef, CSSProperties, useCallback } from "react";
import { Graph, Cell } from "@antv/x6";
import { DeploymentUnitOutlined } from "@ant-design/icons";
import { AppConfig, Page } from "/@/options/appOptions";
import { Button, Card, ConfigProvider, message, Tooltip, Spin, theme as antdTheme } from "antd";
import intl from "react-intl-universal";
import { useRouter } from "next/router";
import StencilEx from "/@/plugins";
import EditorGraph from "../editor/graph";
import styles from "./index.module.less";
import styled, { css } from "styled-components";

import {
    animationInit,
    changeNodeDataEvent,
    isShow,
    nodeClickOrDbClickEvent,
    signalEvent,
    soundPlay,
} from "../editor/ConfigPanel/ConfigNode/event/eventMethod";
import { changeEdgeDataEvent } from "../editor/ConfigPanel/ConfigEdge/eventMethod";
import isMobile from "is-mobile";
import {
    GraphCellEvent,
    GraphEdgeEvent,
    GraphNodeEvent,
} from "/@/common/constants";
import {
    RightSquareOutlined,
    DoubleRightOutlined,
    InteractionOutlined,
    FullscreenOutlined,
    FullscreenExitOutlined,
} from "@ant-design/icons";
import { setRuntimeMode } from "/@/utils/runtimeMode";
import { dbclickedit } from "/@/plugins/texteditor";
import { Canvas3DStage } from "/@/components/canvas3d/Canvas3DStage";
import { translate } from "/@/utils/translate";
import {
    RUNTIME_THEME_TOKENS,
    RuntimeDebugPanel,
    RuntimeSession,
    RuntimeStore,
    normalizePageRuntime,
    normalizeRuntimeCarousel,
    resolveComponentRuntimeSpec,
    runtimeThemeVars,
} from "/@/runtime";


const VIEWER_THEME = {
    token: {
        zIndexPopupBase: 3000,
    },
};

const RUNTIME_VIEWER_BODY_CLASS = "lw-runtime-viewer";
let runtimeViewerCount = 0;

/** 预览期间给 body 加标记类，用于抬高节点内 antd 弹层（下拉、气泡等）的层级 */
function acquireRuntimeViewerBodyClass() {
    runtimeViewerCount += 1;
    document.body.classList.add(RUNTIME_VIEWER_BODY_CLASS);
    return () => {
        runtimeViewerCount = Math.max(runtimeViewerCount - 1, 0);
        if (runtimeViewerCount === 0) {
            document.body.classList.remove(RUNTIME_VIEWER_BODY_CLASS);
        }
    };
}

const WorkArea = styled.div<{
    $bgwidth?: number;
    $bgheight?: number;
    $top?: number;
}>`
    ${({ $bgwidth, $bgheight, $top }) => css`
        overflow-y: auto;
        overflow-x: auto;
        position: fixed;
        .x6-graph-background,
        .x6-graph-grid,
        .x6-graph-svg {
            width: ${$bgwidth}px;
            height: ${$bgheight}px;
            margin-top: ${$top}px;
            position: fixed;
        }
    `}
`;

const TopToolBar = styled.div<{ backgroudColor?: string }>`
    ${({ backgroudColor }) => css`
        background-color: ${backgroudColor};
        height: 43px;
    `}
`;
const Viewer = (props) => {
    const { appConfig, pageIndex, fullScrean, containerId = "container" } = props;
    const [currentPageIndex, setCurrentPageIndex] = useState(-1);
    const [showable, setShowable] = useState(false);
    const pageListRef = useRef<HTMLDivElement>(null);
    const [fullScreenEnabled, setFullScreenEnabled] = useState(false);
    //点击按钮
    const [checkBtnKey, setCheckBtnKey] = useState<number | null>(null);
    const graph = useRef<Graph | null>(null);
    //画布大小
    const [size, setSize] = useState<{ width: number; height: number }>();

    const [topToolColor, setTopToolColor] = useState<string>("#f0f0f0");
    const [runtimeStore, setRuntimeStore] = useState<RuntimeStore | null>(null);
    const runtimeSessionRef = useRef<RuntimeSession | null>(null);
    const currentPageRef = useRef<number>(-1);
    currentPageRef.current = currentPageIndex;
    if (!runtimeSessionRef.current) {
        runtimeSessionRef.current = new RuntimeSession();
    }

    useEffect(() => {
        return acquireRuntimeViewerBodyClass();
    }, []);

    const paddingTop = 0;
    // window.parent.location.href.includes("monitor") && !isMobile() ? 43 : 0;

    const Router = useRouter();
    useEffect(() => {
        setCurrentPageIndex(currentPageIndex);
        window.localStorage.setItem(
            "currentPageIndex",
            String(currentPageIndex)
        );
    }, [currentPageIndex]);

    useEffect(() => {
        StencilEx.registerShapes().then(() => {
            if (appConfig != null && appConfig.pages.length > 0) {
                if (pageIndex != -1) {
                    setCurrentPageIndex(pageIndex);
                } else {
                    setCurrentPageIndex(0);
                }
            }
        });
        dbclickedit();
    }, [appConfig, pageIndex]);

    useEffect(() => {
        if (currentPageIndex == -1) {
            return;
        }
        const config: AppConfig = appConfig;
        if (config != null) {
            //必须先注册非内置组件
            if (config.resolution.type == 1) {
                config.resolution.height = window.screen.height;
                config.resolution.width = window.screen.width;
            }

            if (!config.options?.scroller) {
                config.options = {
                    ...config.options,
                    scroller: {
                        background: {
                            size: {
                                height: config.resolution.height,
                                width: config.resolution.width,
                            },
                        },
                    },
                };
            }
            if (isMobile()) {
                config.resolution.width = window.screen.width;
                // //如果是移动端，则需要减去头尾高度各50
                // config.resolution.height = window.screen.height - 100;
            }

            const resizeFn = (graph) => {
                graph?.resize(
                    document.body.offsetWidth,
                    document.body.offsetHeight - paddingTop
                );
                let width = document.body.offsetWidth;
                let height = document.body.offsetHeight - paddingTop;
                //移动端大小重新判断
                if (isMobile()) {
                    if (
                        window.screen.height - 100 >
                        props.appConfig.resolution.height
                    ) {
                        height = window.screen.height - 103;
                    } else {
                        height = props.appConfig.resolution.height;
                    }

                    if (props.appConfig.resolution.type == 1) {
                        width = window.screen.width;
                    } else {
                        width = props.appConfig.resolution.width;
                    }

                    if (
                        window.screen.width > props.appConfig.resolution.width
                    ) {
                        width = window.screen.width;
                    }
                }

                setSize({
                    width: width,
                    height: height,
                });
            };
            const options: LooseObject = {};
            options.container = document.getElementById(
                containerId
            ) as HTMLElement;
            options.async = true;

            options.interacting = {
                nodeMovable: false,
                edgeLabelMovable: false,
                edgeMovable: false,
            };
            // 预览画布固定：禁用画布平移与滚轮缩放
            options.panning = false;
            options.mousewheel = false;

            if (config.pages[currentPageIndex].pageData != null) {
                options.background = config.pages[currentPageIndex].options
                    ? config.pages[currentPageIndex].options.scroller.background
                    : config.options.scroller.background;
                if (options.background) {
                    options.background.position = "inherit";
                }
                // 大屏暗色 / 工业风主题使用深色画布背景，浅色主题沿用页面配置背景
                if (props.runtime) {
                    const runtimeTheme = normalizePageRuntime(
                        config.pages[currentPageIndex]?.runtime
                    ).theme;
                    if (runtimeTheme !== "light") {
                        options.background = {
                            ...(options.background || {}),
                            color: RUNTIME_THEME_TOKENS[runtimeTheme].bg,
                            position: "inherit",
                        };
                    }
                }

                if (config.pages[currentPageIndex].scale) {
                    // 预览画布固定，不开放滚轮缩放
                    options.mousewheel = false;
                }

                graph!.current = new Graph(options);
            }

            const handleWindowResize = () => {
                resizeFn(graph!.current);
                adjustNormal(config);
                setFullScreenEnabled(document.fullscreenElement != null);
            };
            window.addEventListener("resize", handleWindowResize);
            const handleFullscreenChange = () => {
                setFullScreenEnabled(document.fullscreenElement != null);
            };
            document.addEventListener("fullscreenchange", handleFullscreenChange);

            resizeFn(graph!.current);
            const previousGraph = EditorGraph.graph;
            const previousConfig = EditorGraph.appConfig;
            EditorGraph.graph = graph!.current;
            EditorGraph.appConfig = config;
            setRuntimeMode(true);

            signalEvent(EditorGraph.graph);
            changeNodeDataEvent(EditorGraph.graph);
            changeEdgeDataEvent(EditorGraph.graph);
            nodeClickOrDbClickEvent(EditorGraph.graph, "click");
            nodeClickOrDbClickEvent(EditorGraph.graph, "dblclick");
            EditorGraph.graph?.fromJSON(
                appConfig.pages[currentPageIndex]?.pageData || []
            );

            animationInit(EditorGraph.graph);

            graph!.current?.on("node:mouseenter", ({ cell, e }) => {
                const p = graph!.current.clientToGraph(e.clientX, e.clientY);
                if (cell?.data?.values?.eventAttr?.eventOptions.length > 0) {
                    const element = options.container?.querySelector(
                        `[data-cell-id="${cell.id}"]`
                    );
                    if (element?.getAttribute("style") != "cursor:pointer") {
                        element?.setAttribute("style", "cursor:pointer");
                    }
                }
            });
            graph!.current?.on("node:mouseleave", ({ cell, e }) => {
                cell.removeTools();
            });

            if (!isMobile()) {
                adjustNormal(config);
            }

            let store: RuntimeStore | null = null;
            let carouselTimer: ReturnType<typeof setInterval> | null = null;
            if (props.runtime) {
                store = new RuntimeStore({
                    graph: EditorGraph.graph,
                    pageRuntime: config.pages[currentPageIndex]?.runtime,
                    session: runtimeSessionRef.current ?? undefined,
                    resolveSpec: resolveComponentRuntimeSpec,
                    navigatePage: (target) => {
                        const pages = appConfig?.pages ?? [];
                        let nextIndex: number;
                        if (typeof target === "number") {
                            nextIndex = target;
                        } else {
                            const raw = String(target).trim();
                            if (/^\d+$/.test(raw)) {
                                nextIndex = Number(raw);
                            } else {
                                nextIndex = pages.findIndex(
                                    (page) => page.title === raw
                                );
                            }
                        }
                        if (nextIndex >= 0 && nextIndex < pages.length) {
                            if (nextIndex !== currentPageRef.current) {
                                setCurrentPageIndex(nextIndex);
                            }
                        }
                    },
                    onMessage: (text, tone) => {
                        if (tone === "warn") message.warning(text);
                        else if (tone === "error") message.error(text);
                        else message.info(text);
                    },
                });
                setRuntimeStore(store);
                store.start();

                const handleRuntimeNodeClick = ({ node }) => {
                    store?.dispatchNodeEvent(node, "click");
                };
                const handleRuntimeNodeDblClick = ({ node }) => {
                    store?.dispatchNodeEvent(node, "dblclick");
                };
                const handleRuntimeNodeDataChange = ({ node }) => {
                    store?.handleNodeDataChange(node);
                };
                EditorGraph.graph?.on("node:click", handleRuntimeNodeClick);
                EditorGraph.graph?.on("node:dblclick", handleRuntimeNodeDblClick);
                EditorGraph.graph?.on(
                    "node:change:data",
                    handleRuntimeNodeDataChange
                );

                const pageCount = config.pages?.length ?? 0;
                const carousel = normalizeRuntimeCarousel(
                    config.options?.carousel
                );
                if (pageCount > 1 && carousel.enabled) {
                    carouselTimer = setInterval(() => {
                        setCurrentPageIndex(
                            (previous) => (previous + 1) % pageCount
                        );
                    }, carousel.intervalMs);
                }
            }

            const background = graph.current?.options.background as LooseObject | undefined;
            const color = background?.color == null ? "#f0f0f0" : background.color;
            setTopToolColor((previous) =>
                previous === color ? previous : color
            );

            // getListDevices(graph!.current);
            return () => {
                window.removeEventListener("resize", handleWindowResize);
                document.removeEventListener("fullscreenchange", handleFullscreenChange);
                if (carouselTimer !== null) {
                    clearInterval(carouselTimer);
                    carouselTimer = null;
                }
                if (store) {
                    store.stop();
                    setRuntimeStore((previous) =>
                        previous === store ? null : previous
                    );
                }
                setRuntimeMode(false);
                const currentGraph = graph!.current;
                if (currentGraph) {
                    currentGraph.off(GraphCellEvent.transitionComplete);
                    currentGraph.off(GraphNodeEvent.onChangeData);
                    currentGraph.off(GraphNodeEvent.onClick);
                    currentGraph.off(GraphNodeEvent.onDoubleClick);
                    currentGraph.off(GraphEdgeEvent.onChangeData);
                    currentGraph.off("signal");
                    currentGraph.off("node:mouseleave");
                    currentGraph.off("node:mouseenter");
                    currentGraph.dispose();
                }
                // 预览场景挂载在设计器内，卸载时恢复原画布上下文
                EditorGraph.graph = previousGraph;
                EditorGraph.appConfig = previousConfig;
            };
        }
    }, [
        appConfig,
        containerId,
        currentPageIndex,
        props.runtime,
        props.appConfig.resolution.height,
        props.appConfig.resolution.type,
        props.appConfig.resolution.width,
    ]);

    const pagesList = appConfig.pages.map((page: Page, index) => {
        const style: CSSProperties = {
            // width: "100%",
            // height: 30,
            // margin: "2px auto",
            // padding: 0,
        };
        if (index == currentPageIndex) {
            style.border = "solid 1px black";
        }
        return (
            <div
                key={index}
                style={style}
                className={styles.card}
                onClick={() => {
                    setCurrentPageIndex(index);
                }}
            >
                {page.title}
            </div>
        );
    });

    const changeIsShow = () => {
        if (pageListRef.current) {
            if (showable) {
                setShowable(false);
                pageListRef.current.style.left = "-120px";
            } else {
                setShowable(true);
                pageListRef.current.style.left = "0px";
            }
        }
    };
    /* 获取(<video>)元素 */
    const elem = document.documentElement;

    /* 全屏查看 */

    function openFullscreen() {
        if (elem.requestFullscreen) {
            elem.requestFullscreen();
        } else {
            console.log("error");
        }
    }

    const adjustNormal = (config: AppConfig) => {
        if (!config) return;
        //重要，PC端监控页面自适应代码
        if (config.resolution.type == 1) {
            //按照内容自适应
            (graph!.current as Graph)?.scaleContentToFit({
                padding: 10,
                useCellGeometry: true,
            });
        } else {
            const pageRuntime = normalizePageRuntime(
                config.pages?.[currentPageIndex]?.runtime
            );
            //按照分辨率自适应：等比适配（contain）或拉伸铺满（stretch）
            (graph!.current as Graph)?.scaleContentToFit({
                contentArea: {
                    x: 0,
                    y: 0,
                    width: config.resolution.width,
                    height: config.resolution.height,
                },
                useCellGeometry: true,
                preserveAspectRatio: pageRuntime.fit !== "stretch",
            });
        }
    };

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen?.();
        } else {
            document.documentElement.requestFullscreen?.();
        }
    };

    //const inputs = document.getElementsByTagName("input");

    const handleCheck = (key) => {
        // console.log(key);
        if (key == null) {
            const background = graph.current?.options.background as LooseObject | undefined;
            const color = background?.color == null ? "#f0f0f0" : background.color;
            if (color != topToolColor) {
                setTopToolColor(color);
            }
        } else {
            setTopToolColor("#f0f0f0");
        }
        //点击按钮
        setCheckBtnKey(key);
    };
    const pageRuntime = normalizePageRuntime(
        appConfig?.pages?.[currentPageIndex]?.runtime
    );
    const viewerThemeStyle = runtimeThemeVars(pageRuntime.theme) as CSSProperties;
    const viewerAntdTheme =
        pageRuntime.theme === "light"
            ? VIEWER_THEME
            : { ...VIEWER_THEME, algorithm: antdTheme.darkAlgorithm };
    return (
        <ConfigProvider theme={viewerAntdTheme}>
            <div className={styles.view} style={viewerThemeStyle}>
            {/* {
                window.parent.location.href.includes(
                    "monitor"
                ) &&
                    !isMobile() false && (
                        <TopToolBar backgroudColor={topToolColor}>
                            {/* <Button
                            style={{
                                zIndex: 1001,
                                //  top:"16px",
                                // right:"100px",
                                borderColor: "rgb(34,39,48)",
                                //  position: "absolute",
                                float: "right",
                                margin: "5px",
                            }}
                            type={checkBtnKey === 0 ? "primary" : "default"}
                            onClick={() => handleCheck(0)}
                            size={"middle"}
                        >
                            设备列表
                        </Button> }
                            <Button
                                style={{
                                    zIndex: 1001,
                                    //  top:"16px",
                                    // right:"100px",
                                    borderColor: "rgb(34,39,48)",
                                    //  position: "absolute",
                                    float: "right",
                                    margin: "10px",
                                }}
                                type={checkBtnKey != 0 ? "primary" : "default"}
                                onClick={() => handleCheck(null)}
                                size={"middle"}
                            >
                                系统结构图
                            </Button>
                        </TopToolBar>
                    )
            } */}
            {props.appConfig == null && (
                <div>{intl.get("general.error.viwer")}</div>
            )}
            {/* {props.appConfig != null && (
                <div
                    style={{
                        position: "fixed",
                        zIndex: 1000,
                    }}
                >
                    {/* {props.templateView != true && !props.runtime && (
                        <Button
                            size="middle"
                            style={{
                                marginLeft: "10px",
                                marginTop: "10px",
                                zIndex: 1000,
                                position: "absolute",
                            }}
                            onClick={() => {
                                // Router.push(
                                //     `/editor/${EditorGraph.appConfig.uuid}`
                                // );
                                Router.back();
                            }}
                        >
                            {intl.get("general.view.back")}
                        </Button>
                    )} }

                    {!props.runtime && props.appConfig.pages.length > 1 && (
                        <div ref={pageListRef} className={styles.pageList}>
                            <Tooltip placement="right" title="页面列表 ">
                                <div
                                    className={styles.btn}
                                    onClick={changeIsShow}
                                >
                                    {showable ? (
                                        <DoubleRightOutlined
                                            className={styles.flip}
                                        />
                                    ) : (
                                        <DoubleRightOutlined
                                            style={{
                                                marginLeft: 3,
                                                fontSize: 16,
                                                color: "#8b8a8a",
                                            }}
                                        />
                                    )}
                                </div>
                            </Tooltip>

                            <div className={styles.pageListMain}>
                                {pagesList}
                            </div>
                        </div>
                    )}
                </div>
            )} */}
            {EditorGraph?.appConfig?.pages[props.pageIndex]?.scale && (
                <Tooltip title={translate("viewer.resetSize")}>
                    <Button
                        shape="circle"
                        style={{
                            right: "20px",
                            marginTop: "10px",
                            zIndex: 1000,
                            position: "fixed",
                        }}
                        onClick={() => {
                            adjustNormal(appConfig);
                        }}
                        icon={<InteractionOutlined />}
                    ></Button>
                </Tooltip>
            )}
            {props.runtime && (
                <Tooltip
                    title={translate(
                        fullScreenEnabled
                            ? "viewer.exitFullscreen"
                            : "viewer.fullscreen"
                    )}
                >
                    <Button
                        shape="circle"
                        style={{
                            right: "20px",
                            top: "10px",
                            zIndex: 1500,
                            position: "fixed",
                        }}
                        onClick={toggleFullscreen}
                        icon={
                            fullScreenEnabled ? (
                                <FullscreenExitOutlined />
                            ) : (
                                <FullscreenOutlined />
                            )
                        }
                    />
                </Tooltip>
            )}
            {props.runtime &&
                appConfig?.pages &&
                appConfig.pages.length > 1 && (
                    <div
                        style={{
                            position: "fixed",
                            left: "50%",
                            bottom: 14,
                            transform: "translateX(-50%)",
                            zIndex: 1500,
                            display: "flex",
                            gap: 6,
                            padding: "4px 8px",
                            borderRadius: 16,
                            background: "rgba(0, 0, 0, 0.55)",
                            maxWidth: "80vw",
                            overflowX: "auto",
                        }}
                    >
                        {appConfig.pages.map((page, index) => {
                            const active = index === currentPageIndex;
                            return (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => setCurrentPageIndex(index)}
                                    style={{
                                        border: "none",
                                        cursor: "pointer",
                                        padding: "2px 10px",
                                        borderRadius: 12,
                                        fontSize: 12,
                                        whiteSpace: "nowrap",
                                        color: active ? "#fff" : "#d9e6f7",
                                        background: active
                                            ? "var(--lw-screen-accent, #2f9bff)"
                                            : "transparent",
                                    }}
                                >
                                    {page.title}
                                </button>
                            );
                        })}
                    </div>
                )}
            {props.runtime && <RuntimeDebugPanel store={runtimeStore} />}
            {props.fullScrean &&
                !fullScreenEnabled &&
                props.runtime &&
                !fullScrean && (
                    <Button
                        style={{
                            marginLeft: "10px",
                            marginTop: "10px",
                            zIndex: 1000,
                            position: "fixed",
                        }}
                        onClick={() => {
                            openFullscreen();
                        }}
                    >
                        {translate("viewer.fullscreen")}
                    </Button>
                )}

            <Canvas3DStage
                mode="2d"
                style={{ flex: 1, minHeight: 0, width: "100%" }}
            >
                <WorkArea
                    $bgwidth={size?.width}
                    $bgheight={size?.height}
                    $top={paddingTop}
                    id={containerId}
                ></WorkArea>
            </Canvas3DStage>
            </div>
        </ConfigProvider>
    );
};

export default Viewer;
