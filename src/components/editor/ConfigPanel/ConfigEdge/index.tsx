import React, { useEffect, useState, useRef, memo } from "react";
import { Row, Col } from "/@/components/common/Grid";
import { Tabs, Slider, Select, Switch } from "antd";
import EditorGraph from "../../graph";
import { Cell, Edge } from "@antv/x6";
import intl from "react-intl-universal";
import { EdgeTypes, EdgeRouters } from "/@/common/constants";
import { arrowTypeStart, arrowTypeEnd } from "./arrowtype";
import styles from "./configedge.module.less";
import { Shape } from "@antv/x6";
import style from "../../ToolBar/index.module.less";
import { DebouncedColor } from "../../../common/inputColor";
import { AnimationEdge } from "./animation";
import { RuntimeNodeEditor } from "../ConfigNode/RuntimeNodeEditor";
import { translate } from "/@/utils/translate";
import { edgeDefaultOptions } from "/@/options/edgeOptions";
import { useLocale } from "/@/locale/useLocale";
interface IProps {
    id: string;
}
interface EdgeAttrs {
    stroke: string;
    strokeWidth: number;
    connector: string;
    shape: string;
    sourceMarker: string;
    targetMarker: string;
    edgeRouter?: string;
}

interface attr {
    name: string;
}
const ConfigEdge = memo((props: IProps) => {
    useLocale();
    const { id } = props;
    const [attrs, setAttrs] = useState<EdgeAttrs>({
        stroke: edgeDefaultOptions.stroke,
        strokeWidth: edgeDefaultOptions.strokeWidth,
        connector: "normal",
        shape: "edge",
        sourceMarker: "straight",
        targetMarker: "classic",
        edgeRouter: "manhattan",
    });
    const { Option } = Select;
    const cellRef = useRef<Cell | undefined>(undefined);
    useEffect(() => {
        const cellView = EditorGraph.graph.findViewByCell(id);
        if (cellView) cellRef.current = cellView.cell;

        if (id && cellRef.current?.isEdge()) {
            const connector = cellRef.current.getConnector() || {
                name: "normal",
            };
            const cellStrokeDasharray = cellRef.current.attr(
                "line/strokeDasharray"
            );
            const cellStrokeColor = cellRef.current!.attr("line/stroke");
            const cellSourceMarker =
                cellRef.current.attr<attr>("line/sourceMarker")?.name ??
                (cellRef.current.attr<attr>("line/sourceMarker") || "");
            const cellTargetMarker =
                cellRef.current.attr<attr>("line/targetMarker")?.name ??
                cellRef.current.attr<attr>("line/targetMarker");
            const router = cellRef.current.getRouter() || { name: "normal" };

            const shape = cellStrokeDasharray ? "dottedEdge" : "edge";
            const sourceMarker = cellSourceMarker || "straight";
            const targetMarker = cellTargetMarker || "straight";

            setAttr("strokeWidth", cellRef.current.attr("line/strokeWidth"));
            setAttr("connector", connector.name);
            setAttr("shape", shape);
            setAttr("sourceMarker", sourceMarker);
            setAttr("targetMarker", targetMarker);
            setAttr("edgeRouter", router.name);
            setAttr("stroke", cellStrokeColor)
        }
    }, [id]);
    const setAttr = (key: string, val: LooseValue) => {
        setAttrs((prev) => ({
            ...prev,
            [key]: val,
        }));
    };

    const onStrokeChange = (val: string) => {
        setAttr("stroke", val);
        cellRef.current!.attr("line/stroke", val);
    };

    const onStrokeWidthChange = (val: number) => {
        setAttr("strokeWidth", val);
        cellRef.current!.attr("line/strokeWidth", val);
        Shape.Edge.config({
            attrs: {
                line: {
                    strokeWidth: val,
                },
            },
        });
    };
    const onConnectorChange = (val: string) => {
        setAttr("connector", val);
        const cell = cellRef.current as Edge;
        cell.setConnector(val);
    };
    const onEdgestyleChange = (val: string) => {
        setAttr("shape", val);
        if (val == "edge") {
            cellRef.current?.attr("line/strokeDasharray", undefined);
        }
        if (val == "dottedEdge") {
            cellRef.current?.attr("line/strokeDasharray", 5);
        }
    };
    const onSourcemarkerChange = (val: string) => {
        setAttr("sourceMarker", val);
        cellRef.current!.attr(
            "line/sourceMarker",
            val === "straight" ? "" : val
        );
    };
    const onTargetmarkerChange = (val: string) => {
        setAttr("targetMarker", val);
        cellRef.current!.attr(
            "line/targetMarker",
            val === "straight" ? "" : val
        );
    };

    const onEdgeRouterChange = (val: string) => {
        const cell = cellRef.current as Edge;
        cell.setRouter(val);
        setAttr("edgeRouter", val);
    };
    const startChild = arrowTypeStart.map((item) => {
        return (
            <Option value={item[0]} key={item[0]}>
                <div
                    className={
                        styles.geIcon + " " + styles[`geSprite-${item[1]}`]
                    }
                ></div>
                {intl.get(item[2])}
            </Option>
        );
    });
    const endChild = arrowTypeEnd.map((item) => {
        return (
            <Option value={item[0]} key={item[0]}>
                <div
                    className={
                        styles.geIcon + " " + styles[`geSprite-${item[1]}`]
                    }
                ></div>
                {intl.get(item[2])}
            </Option>
        );
    });
    const edgeTypesList = EdgeTypes.map((item) => {
        const { type, labelKey } = item;
        return (
            <Option key={type} value={type}>
                {translate(labelKey)}
            </Option>
        );
    });

    const edgeRoutesList = EdgeRouters.map((item) => {
        const { type, labelKey } = item;
        return (
            <Option key={type} value={type}>
                {translate(labelKey)}
            </Option>
        );
    });

    return (
        <Tabs defaultActiveKey="1" centered items={[
            {
                key: "1",
                label: intl.get("general.facade"),
                children: (
                    <div
                        style={{
                            width: "100%",
                            boxSizing: "border-box",
                        }}
                    >
                        <Row align="middle" justify="center">
                            <Col span={8}>{intl.get("general.edgeWidth")}</Col>
                            <Col span={10}>
                                <Slider
                                    min={1}
                                    max={15}
                                    step={1}
                                    value={attrs.strokeWidth}
                                    onChange={onStrokeWidthChange}
                                />
                            </Col>
                            <Col span={2}>
                                <div className="result">{attrs.strokeWidth}</div>
                            </Col>
                        </Row>
                        <Row align="middle" justify="center">
                            <Col span={8}>{intl.get("general.edgeColor")}</Col>
                            <Col span={12}>
                                <DebouncedColor
                                    value={attrs?.stroke}
                                    style={{ width: "100%" }}
                                    onChange={onStrokeChange}
                                />
                            </Col>
                        </Row>
                        <Row align="middle" justify="center">
                            <Col span={8}>{intl.get("general.edgeType")}</Col>
                            <Col span={12}>
                                <Select
                                    style={{ width: "100%" }}
                                    value={attrs.connector}
                                    onChange={onConnectorChange}
                                >
                                    {edgeTypesList}
                                </Select>
                            </Col>
                        </Row>
                        {attrs.edgeRouter && (
                            <Row align="middle" justify="center">
                                <Col span={8}>
                                    {intl.get("general.tool.router")}
                                </Col>
                                <Col span={12}>
                                    <Select
                                        style={{ width: "100%" }}
                                        value={attrs.edgeRouter}
                                        onChange={onEdgeRouterChange}
                                    >
                                        {edgeRoutesList}
                                    </Select>
                                </Col>
                            </Row>
                        )}
                        <Row align="middle" justify="center">
                            <Col span={8}>{intl.get("general.edgeStyle")}</Col>
                            <Col span={12}>
                                <Select
                                    style={{ width: "100%" }}
                                    value={attrs.shape}
                                    onChange={onEdgestyleChange}
                                >
                                    <Select.Option value="edge">
                                        {translate("general.edge")}
                                    </Select.Option>
                                    <Select.Option value="dottedEdge">
                                        {translate("general.dottedEdge")}
                                    </Select.Option>
                                </Select>
                            </Col>
                        </Row>
                        <Row align="middle" justify="center">
                            <Col span={8}>{intl.get("general.beginningArrow")}</Col>
                            <Col span={12}>
                                <Select
                                    style={{ width: "100%" }}
                                    value={attrs.sourceMarker}
                                    onChange={onSourcemarkerChange}
                                >
                                    <Option value="straight">
                                        <div className={style.straight}>
                                            <svg
                                                _ngcontent-xmn-c51=""
                                                xmlns="http://www.w3.org/2000/svg"
                                                version="1.1"
                                            >
                                                <g
                                                    _ngcontent-xmn-c51=""
                                                    fill="none"
                                                    stroke="black"
                                                    strokeWidth="1"
                                                >
                                                    <path
                                                        _ngcontent-xmn-c51=""
                                                        d="M0 9 l100 0"
                                                    ></path>
                                                </g>
                                            </svg>
                                        </div>
                                        {translate("editor.edge.noArrow")}
                                    </Option>
                                    {startChild}
                                </Select>
                            </Col>
                        </Row>
                        <Row align="middle" justify="center">
                            <Col span={8}>{intl.get("general.atEndArrow")}</Col>
                            <Col span={12}>
                                <Select
                                    style={{ width: "100%" }}
                                    value={attrs.targetMarker}
                                    onChange={onTargetmarkerChange}
                                >
                                    <Option value="straight">
                                        <div className={style.straight}>
                                            <svg
                                                _ngcontent-xmn-c51=""
                                                xmlns="http://www.w3.org/2000/svg"
                                                version="1.1"
                                            >
                                                <g
                                                    _ngcontent-xmn-c51=""
                                                    fill="none"
                                                    stroke="black"
                                                    strokeWidth="1"
                                                >
                                                    <path
                                                        _ngcontent-xmn-c51=""
                                                        d="M0 9 l100 0"
                                                    ></path>
                                                </g>
                                            </svg>
                                        </div>
                                        {translate("editor.edge.noArrow")}
                                    </Option>
                                    {endChild}
                                </Select>
                            </Col>
                        </Row>
                    </div>
                )
            },
            {
                key: "2",
                label: intl.get("general.animationProp"),
                children: <AnimationEdge id={id} />
            },
            {
                key: "3",
                label: translate("runtime.tab.interaction"),
                children: (
                    <RuntimeNodeEditor
                        id={id}
                        targets={["animation", "visible", "color"]}
                        defaultTarget="animation"
                        allowEvents={false}
                        targetLabelKeys={{
                            color: "runtime.binding.target.lineColor",
                        }}
                    />
                )
            }
        ]}>
            {/* <TabPane tab={intl.get("general.facade")} key="1">
                <div
                    style={{
                        width: "100%",
                        boxSizing: "border-box",
                    }}
                >
                    <Row align="middle" justify="center">
                        <Col span={8}>{intl.get("general.edgeWidth")}</Col>
                        <Col span={10}>
                            <Slider
                                min={1}
                                max={15}
                                step={1}
                                value={attrs.strokeWidth}
                                onChange={onStrokeWidthChange}
                            />
                        </Col>
                        <Col span={2}>
                            <div className="result">{attrs.strokeWidth}</div>
                        </Col>
                    </Row>
                    <Row align="middle" justify="center">
                        <Col span={8}>{intl.get("general.edgeColor")}</Col>
                        <Col span={12}>
                            <DebouncedColor
                                value={attrs?.stroke}
                                style={{ width: "100%" }}
                                onChange={onStrokeChange}
                            />
                        </Col>
                    </Row>
                    <Row align="middle" justify="center">
                        <Col span={8}>{intl.get("general.edgeType")}</Col>
                        <Col span={12}>
                            <Select
                                style={{ width: "100%" }}
                                value={attrs.connector}
                                onChange={onConnectorChange}
                            >
                                {edgeTypesList}
                            </Select>
                        </Col>
                    </Row>
                    {attrs.edgeRouter && (
                        <Row align="middle" justify="center">
                            <Col span={8}>
                                {intl.get("general.tool.router")}
                            </Col>
                            <Col span={12}>
                                <Select
                                    style={{ width: "100%" }}
                                    value={attrs.edgeRouter}
                                    onChange={onEdgeRouterChange}
                                >
                                    {edgeRoutesList}
                                </Select>
                            </Col>
                        </Row>
                    )}
                    <Row align="middle" justify="center">
                        <Col span={8}>{intl.get("general.edgeStyle")}</Col>
                        <Col span={12}>
                            <Select
                                style={{ width: "100%" }}
                                value={attrs.shape}
                                onChange={onEdgestyleChange}
                            >
                                <Select.Option value="edge">
                                    {translate("general.edge")}
                                </Select.Option>
                                <Select.Option value="dottedEdge">
                                    {translate("general.dottedEdge")}
                                </Select.Option>
                            </Select>
                        </Col>
                    </Row>
                    <Row align="middle" justify="center">
                        <Col span={8}>{intl.get("general.beginningArrow")}</Col>
                        <Col span={12}>
                            <Select
                                style={{ width: "100%" }}
                                value={attrs.sourceMarker}
                                onChange={onSourcemarkerChange}
                            >
                                <Option value="straight">
                                    <div className={style.straight}>
                                        <svg
                                            _ngcontent-xmn-c51=""
                                            xmlns="http://www.w3.org/2000/svg"
                                            version="1.1"
                                        >
                                            <g
                                                _ngcontent-xmn-c51=""
                                                fill="none"
                                                stroke="black"
                                                strokeWidth="1"
                                            >
                                                <path
                                                    _ngcontent-xmn-c51=""
                                                    d="M0 9 l100 0"
                                                ></path>
                                            </g>
                                        </svg>
                                    </div>
                                    无箭头
                                </Option>
                                {startChild}
                            </Select>
                        </Col>
                    </Row>
                    <Row align="middle" justify="center">
                        <Col span={8}>{intl.get("general.atEndArrow")}</Col>
                        <Col span={12}>
                            <Select
                                style={{ width: "100%" }}
                                value={attrs.targetMarker}
                                onChange={onTargetmarkerChange}
                            >
                                <Option value="straight">
                                    <div className={style.straight}>
                                        <svg
                                            _ngcontent-xmn-c51=""
                                            xmlns="http://www.w3.org/2000/svg"
                                            version="1.1"
                                        >
                                            <g
                                                _ngcontent-xmn-c51=""
                                                fill="none"
                                                stroke="black"
                                                strokeWidth="1"
                                            >
                                                <path
                                                    _ngcontent-xmn-c51=""
                                                    d="M0 9 l100 0"
                                                ></path>
                                            </g>
                                        </svg>
                                    </div>
                                    无箭头
                                </Option>
                                {endChild}
                            </Select>
                        </Col>
                    </Row>
                </div>
            </TabPane> 
            <TabPane tab={intl.get("general.animationProp")} key="2">
                <AnimationEdge id={id} />
            </TabPane> */}
        </Tabs>
    );
});
export { ConfigEdge };
