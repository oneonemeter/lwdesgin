import React, { useEffect, useState, useRef, memo, useCallback } from "react";
import { Row, Col } from "/@/components/common/Grid";
import { Select, Slider, Switch, Input, InputNumber } from "antd";
import EditorGraph from "../../graph";
import intl from "react-intl-universal";
import _ from "lodash";

import type { BackgroundOptions } from "@antv/x6/lib/registry/background";
import type { GridOptions } from "@antv/x6/lib/graph/grid";
import { GraphEvent } from "/@/common/constants";
import { Graph, Size } from "@antv/x6";
import { ImageSelect } from "../../../common/selectImage";
import { DebouncedColor } from "/@/components/common/inputColor";
import { translate } from "/@/utils/translate";
import { useLocale } from "/@/locale/useLocale";
import { CLOUDCOMPONENT_GROUPCHILD } from "/@/common/constants";
import { Transform } from "@antv/x6";
import { Scroller } from "@antv/x6";
import {
    drawDesignerBackground,
    resolveDesignerBackground,
} from "../../graph/designerTheme";
import { useDesignerTheme } from "../../graph/useDesignerTheme";

const { Option } = Select;
interface IndexProps {
    pageIndex: number;
}

const PageAttr = memo((props: IndexProps) => {
    useLocale();
    useDesignerTheme();
    const [grid, setGrid] = useState<GridOptions>({
        visible: true,
        size: 10,
    });
    const [bg, setBg] = useState<BackgroundOptions>({
        color: "#f0f0f0",
        image: undefined,
        opacity: 1,
    });

    const [resolution, setResolution] = useState<Size>({
        width: 1920,
        height: 1080,
    });

    const [resolutionType, setResolutionType] = useState(1);
    const [scale, setScale] = useState<boolean | undefined>(false);

    const [zoom, setZoom] = useState(1);

    const pcResolutions = [
        [0, 0],
        [-1, -1],
        [1024, 768],
        [1366, 768],
        [1280, 800],
        [1440, 900],
        [1920, 1080],
        [2048, 1280],
        [4096, 2160],
    ];
    const pcResolutionStrings = [
        intl.get("general.resolution.custom"),
        intl.get("general.resolution.autosize"),
        "1024x768",
        "1366x768",
        "1280x800",
        "1440x900",
        "1920x1080",
        "2048x1280",
        "4096x2160",
    ];

    const scaleTypes = [
        { value: "fixed", label: translate("config.page.scale.fixed") },
        { value: "scale", label: translate("config.page.scale.scale") },
    ];

    const refGraph = useRef<Graph | undefined>(undefined);
    const refMinimap = useRef<HTMLDivElement>(null);

    const onScale = () => {
        if (refGraph.current != null) {
            setZoom(refGraph.current.zoom());
        }
    };
    const [width_, setWidth_] = useState(
        EditorGraph.appConfig.resolution.width
    );
    const [height_, setHeight_] = useState(
        EditorGraph.appConfig.resolution.height
    );
    const initialPageIndex = useRef(props.pageIndex);
    // 画布尺寸改变，设定组件宽高也改变
    useEffect(() => {
        EditorGraph.graph.use(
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
                    maxWidth: width_,
                    maxHeight: height_,
                    orthogonal: false,
                    restrict: true,
                    autoScroll: true,
                    preserveAspectRatio: false,
                    allowReverse: false,
                },
            })
        );
        // EditorGraph.graph.options.resizing = {
        //     enabled: (node) => {
        //         const nodeData = node.getData();
        //         let isGroup = false;
        //         if (nodeData && nodeData[CLOUDCOMPONENT_GROUPCHILD] === true) {
        //             isGroup = true;
        //         }
        //         if (
        //             !(node?.data
        //                 ? node.data?.moveable == true ||
        //                 node.data?.moveable == undefined
        //                 : true)
        //         ) {
        //             isGroup = true;
        //         }
        //         return !isGroup;
        //     },
        //     minWidth: 0,
        //     minHeight: 0,
        //     maxWidth: width_,
        //     maxHeight: height_,
        //     orthogonal: false,
        //     restricted: true,
        //     autoScroll: true,
        //     preserveAspectRatio: false,
        //     allowReverse: false,
        // }
    }, [width_, height_]);

    useEffect(() => {
        const graph = EditorGraph.graph;
        refGraph.current = graph;
        graph.on(GraphEvent.onScale, onScale);

        const pageIndex = initialPageIndex.current;
        const minimapHost = refMinimap.current;
        const minimap = EditorGraph.minimap?.container as HTMLDivElement | null | undefined;
        if (minimap) {
            minimap.style.display = "flex";
            minimap.style.marginLeft = "20px";
            minimapHost?.appendChild(minimap);
        }

        const backgroundOption =
            (EditorGraph.appConfig.pages[pageIndex]?.options?.scroller
                .background as BackgroundOptions) || {};
        backgroundOption.size = {
            width: EditorGraph.appConfig.resolution.width,
            height: EditorGraph.appConfig.resolution.height,
        };

        setZoom(refGraph.current.zoom());
        if (EditorGraph.appConfig.pages[pageIndex]?.options?.grid) {
            setGrid(
                EditorGraph.appConfig.pages[pageIndex]?.options?.grid
            );
        }
        //第一次载入后这里加载背景（按当前皮肤解析底色，暗色下不会变白）
        drawDesignerBackground(refGraph.current, backgroundOption);
        setBg(backgroundOption);
        setResolutionType(EditorGraph.appConfig.resolution.type);
        setScale(EditorGraph.appConfig.pages[pageIndex]?.scale);
        // setCustomResolution(backgroundOption.size)
        return () => {
            graph.off(GraphEvent.onScale, onScale);
            if (minimap && minimap.parentElement === minimapHost) {
                minimapHost?.removeChild(minimap);
            }
        };
    }, []);

    useEffect(() => {
        if (props.pageIndex >= 0) {
            if (EditorGraph.appConfig.pages[props.pageIndex]?.options?.grid) {
                setGrid(
                    EditorGraph.appConfig.pages[props.pageIndex]?.options?.grid
                );
            }
            setScale(EditorGraph.appConfig.pages[props.pageIndex]?.scale);
            setBg(
                EditorGraph.appConfig.pages[props.pageIndex]?.options?.scroller
                    .background || {}
            );
        }
    }, [props.pageIndex]);

    const setGridSize = (value: number) => {
        let size = _.toInteger(value);
        if (size < 1) {
            size = 1;
        } else if (size > 100) {
            size = 100;
        }
        grid.size = size;
        if (EditorGraph.appConfig.pages[props.pageIndex]?.options?.grid?.size) {
            EditorGraph.appConfig.pages[props.pageIndex].options.grid.size =
                size;
        }
        setGrid({ ...grid });
        refGraph.current!.setGridSize(grid.size);
    };

    const setBackground = () => {
        if (EditorGraph.appConfig.pages[props.pageIndex]?.options?.scroller) {
            EditorGraph.appConfig.pages[
                props.pageIndex
            ].options.scroller.background = { ...bg };
        }

        if (refGraph.current) {
            drawDesignerBackground(refGraph.current, bg);
        }
        setBg({ ...bg });
    };

    const setBackGroudUrl = (url: string | undefined) => {
        bg.image = url;
        setBackground();
    };

    const setZoomTo = (factor: number) => {
        setZoom(factor);
        refGraph.current!.zoomTo(factor);
    };

    const setResolutionRadio: (value: number) => void = (value) => {
        EditorGraph.appConfig.resolution.type = value;
        if (value >= 1) {
            const size: Size = {
                width: window.screen.width,
                height: window.screen.height,
            };
            setWidth_(window.screen.width);
            setHeight_(window.screen.height);
            if (value >= 2) {
                size.width = pcResolutions[value][0];
                size.height = pcResolutions[value][1];
                setWidth_(pcResolutions[value][0]);
                setHeight_(pcResolutions[value][1]);
            }
            setCustomResolution(size);
        }
        setResolutionType(EditorGraph.appConfig.resolution.type);
    };

    const setCustomResolution = (size: Size) => {
        //  const beforeWidth = EditorGraph.appConfig.resolution.width;
        // const beforeHeight = EditorGraph.appConfig.resolution.height;
        EditorGraph.appConfig.resolution.width = size.width;
        EditorGraph.appConfig.resolution.height = size.height;
        bg.size = {
            width: size.width,
            height: size.height,
        };
        drawDesignerBackground(refGraph.current!, bg);
        refGraph.current!.resize(size.width, size.height);
        // console.log(size.width/beforeWidth,size.height/beforeHeight)
        // console.log(size.width, size.height)
        // const cells = refGraph.current!.getCells();
        // cells.forEach((cell: LooseObject)=>{
        //     if(cell.isNode()){
        //         const {x,y} = cell.position();
        //         const {width,height} = cell.size();
        //         cell.position(x*size.width/beforeWidth,y*size.height/beforeHeight);
        //         if(cell.getChildren()==null){
        //             cell.size(width*size.width/beforeWidth,height*size.height/beforeHeight);
        //         }
        //     }

        // });

        EditorGraph.appConfig.pages.forEach((page, index) => {
            page.options.scroller.background.size = {
                width: size.width,
                height: size.height,
            };

            // page.pageData?.cells.forEach(cell => {
            //     if(cell.position){
            //         const {x,y} = cell.position;
            //         const {width,height} = cell.size;
            //         cell.position.x = x*size.width/beforeWidth;
            //         cell.position.y = y*size.height/beforeHeight;
            //         cell.size.width = width*size.width/beforeWidth;
            //         cell.size.height = height*size.height/beforeHeight;
            //     }

            // });
        });
        setResolution(size);
    };

    return (
        <div
            style={{
                width: "100%",
                boxSizing: "border-box",
            }}
        >
            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.background.color")}</Col>
                <Col span={12}>
                    <DebouncedColor
                        value={
                            resolveDesignerBackground(bg).color || "#fff"
                        }
                        style={{ width: "100%" }}
                        onChange={(val) => {
                            bg.color = val;
                            setBackground();
                        }}
                    />
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}> {intl.get("general.grid")}</Col>
                <Col span={12}>
                    <Switch
                        checked={grid?.visible}
                        onChange={(checked, e) => {
                            grid.visible = checked;
                            if (
                                EditorGraph.appConfig.pages[props.pageIndex]
                                    ?.options?.grid.visible != null
                            ) {
                                EditorGraph.appConfig.pages[
                                    props.pageIndex
                                ].options.grid.visible = checked;
                            }

                            setGrid({ ...grid });
                            checked
                                ? refGraph.current!.showGrid()
                                : refGraph.current!.hideGrid();
                        }}
                    />
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}> {intl.get("general.grid.size")}</Col>
                <Col span={12}>
                    <InputNumber
                        value={grid?.size}
                        style={{
                            width: "165px",
                        }}
                        onChange={(e) => {
                            if (e != null) {
                                setGridSize(e);
                            }
                        }}
                    />
                </Col>
            </Row>
            <Row align="top" justify="center">
                <Col span={8}>{intl.get("general.background.image")}</Col>
                <Col span={12}>
                    <ImageSelect value={bg.image} onChange={setBackGroudUrl} />
                </Col>
            </Row>
            {bg.image != null && bg.image.trim().length > 0 && (
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.background.opacity")}</Col>
                    <Col span={10}>
                        <Slider
                            min={0.05}
                            max={1}
                            step={0.05}
                            value={bg.opacity}
                            onChange={(val: number) => {
                                bg.opacity = val;
                                setBackground();
                            }}
                        />
                    </Col>
                    <Col span={2}>
                        <div className="result">{bg.opacity?.toFixed(2)}</div>
                    </Col>
                </Row>
            )}

            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.zoom")}</Col>
                <Col span={10}>
                    <Slider
                        min={0.2}
                        max={10}
                        step={0.1}
                        value={zoom}
                        onChange={(val: number) => {
                            setZoomTo(val);
                        }}
                    />
                </Col>
                <Col span={2}>
                    <div className="result">{zoom.toFixed(2)}</div>
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}>{translate("config.page.displayMode")}</Col>
                <Col span={12}>
                    <Select
                        value={scale === true ? "scale" : "fixed"}
                        onChange={(value) => {
                            const isScale = value == "scale";
                            EditorGraph.appConfig.pages[props.pageIndex].scale =
                                isScale;
                            setScale(isScale);
                        }}
                    >
                        {scaleTypes.map((item) => {
                            return (
                                <Option key={item.value} value={item.value}>
                                    {item.label}
                                </Option>
                            );
                        })}
                    </Select>
                </Col>
            </Row>
            <div>
                {EditorGraph.appConfig.mode === 0 && (
                    <div>
                        <Row align="middle" justify="center">
                            <Col span={20}>
                                {intl.get("general.resolution.ratio")}
                            </Col>
                        </Row>
                        <Row align="middle" justify="center">
                            <Col span={20}>
                                <Select
                                    onChange={setResolutionRadio}
                                    style={{ width: "100%" }}
                                    value={resolutionType}
                                >
                                    {pcResolutionStrings.map(
                                        (resolution, index) => {
                                            return (
                                                <Option
                                                    key={index}
                                                    value={index}
                                                >
                                                    {resolution}
                                                </Option>
                                            );
                                        }
                                    )}
                                </Select>
                            </Col>
                        </Row>
                    </div>
                )}
                {resolutionType == 0 && (
                    <Row align="middle" justify="center">
                        <Col span={3}>
                            <span>{intl.get("general.thickness")}</span>
                        </Col>
                        <Col span={7}>
                            <InputNumber
                                style={{ width: "80px" }}
                                min={100}
                                max={10000}
                                value={EditorGraph.appConfig.resolution.width}
                                onChange={(value) => {
                                    if (value != null) {
                                        setCustomResolution({
                                            width: value,
                                            height: EditorGraph.appConfig
                                                .resolution.height,
                                        });
                                        setWidth_(value);
                                    }
                                }}
                            ></InputNumber>
                        </Col>
                        <Col span={3}>
                            <span>{intl.get("general.altitude")}</span>
                        </Col>
                        <Col span={7}>
                            <InputNumber
                                style={{ width: "80px" }}
                                min={100}
                                max={10000}
                                value={EditorGraph.appConfig.resolution.height}
                                onChange={(value) => {
                                    if (value != null) {
                                        setCustomResolution({
                                            width: EditorGraph.appConfig
                                                .resolution.width,
                                            height: value,
                                        });
                                        setHeight_(value);
                                    }
                                }}
                            ></InputNumber>
                        </Col>
                    </Row>
                )}
            </div>

            <div ref={refMinimap}></div>
            <div style={{ height: "5px" }}></div>
        </div>
    );
});
export { PageAttr };
