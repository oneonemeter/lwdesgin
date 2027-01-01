/* eslint-disable react-refresh/only-export-components -- 边动画的类型/归一化工具与面板放在一起便于维护 */
import React, { useEffect, useState, useRef } from "react";
import { Row, Col } from "/@/components/common/Grid";
import { Slider, Select, Switch, Divider, InputNumber } from "antd";
import intl from "react-intl-universal";
import { Edge, EdgeView } from "@antv/x6";
import { DebouncedColor } from "../../../common/inputColor";
import EditorGraph from "../../graph";
import { translate } from "/@/utils/translate";
import {
    Animation,
    EdgeMotionPoint,
    EDGE_MOTION_POINTS,
    EDGE_TOKEN_POINTS,
    normalizeEdgeAnimation,
} from "./animationOption";
import { animationFn } from "./eventMethod";

export type {
    Animation,
    EdgeMotionPoint,
};
export {
    EDGE_MOTION_POINTS,
    EDGE_TOKEN_POINTS,
    normalizeEdgeAnimation,
};

const pointOptions: { value: EdgeMotionPoint; labelKey: string }[] = [
    { value: "circle", labelKey: "general.dot" },
    { value: "waterDrop", labelKey: "general.effect.waterDrop" },
    { value: "arrow", labelKey: "general.effect.arrow" },
    { value: "flow", labelKey: "general.effect.flow" },
    { value: "breath", labelKey: "general.effect.breath" },
    { value: "rect", labelKey: "general.rectangular" },
];

export const AnimationEdge = (props) => {
    const { id } = props;
    const { Option } = Select;
    const edgeRef = useRef<Edge | undefined>(undefined);
    const [animation, setAnimations] = useState<Animation>(
        normalizeEdgeAnimation(
            EditorGraph.graph?.getCellById(props.id)?.data?.values?.animation
        )
    );

    useEffect(() => {
        const cellView = EditorGraph.graph?.findViewByCell(id);
        if (cellView && cellView.isEdgeView()) edgeRef.current = cellView.cell;
        const data: LooseObject = edgeRef.current?.getData();
        setAnimations(normalizeEdgeAnimation(data?.values?.animation));
    }, [id]);

    useEffect(() => {
        if (!animation) return;
        const cell = edgeRef.current;
        if (!cell) return;
        // replaceData 整体写入，确保旧工程的条件配置字段被真正移除
        const data = cell.getData() ?? {};
        cell.replaceData(
            {
                ...data,
                values: { ...(data.values ?? {}), animation },
            },
            { silent: true }
        );
        // 开关或参数变化时实时播放/停止动画（设计态与运行时均可预览）
        const view = EditorGraph.graph?.findViewByCell(cell);
        if (view?.isEdgeView?.()) animationFn(view as EdgeView, animation);
    }, [animation, animation?.value]);

    const setAnimation = (key: string, val: LooseValue) => {
        setAnimations((prev) => ({
            ...prev,
            [key]: val,
        }));
    };

    /** 开关直接控制播放，同时清掉旧工程的条件配置 */
    const toggleAnimation = (checked: boolean) => {
        setAnimations((prev) => ({
            ...prev,
            value: checked,
            dataType: "boolean",
            config: undefined,
        }));
    };

    const isToken = EDGE_TOKEN_POINTS.includes(animation.point);
    const isLine = animation.point === "flow" || animation.point === "breath";
    const sizeLabel = isLine
        ? translate("general.lineWidth")
        : animation.point === "circle"
          ? translate("general.dotSize")
          : translate("general.motionSize");

    return (
        <div
            style={{
                width: "100%",
                boxSizing: "border-box",
            }}
        >
            <Row align="middle" justify="center">
                <Divider titlePlacement="start">
                    {translate("general.animation")}
                </Divider>
                <Col span={8}>{intl.get("general.playAnimation")}</Col>
                <Col span={12} style={{ display: "flex" }}>
                    <Switch
                        checked={Boolean(animation.value)}
                        onClick={(checked) => toggleAnimation(checked)}
                    />
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.effectMovement")}</Col>
                <Col span={12}>
                    <Select
                        style={{ width: "100%" }}
                        value={animation.point}
                        onChange={(val) => setAnimation("point", val)}
                    >
                        {pointOptions.map((item) => (
                            <Option value={item.value} key={item.value}>
                                {translate(item.labelKey)}
                            </Option>
                        ))}
                    </Select>
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.movementColor")}</Col>
                <Col span={12}>
                    <DebouncedColor
                        value={animation.pointcolor}
                        style={{ width: "100%" }}
                        onChange={(val) => setAnimation("pointcolor", val)}
                    />
                </Col>
            </Row>
            {animation.point === "breath" ? (
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.timeLength")}</Col>
                    <Col span={12}>
                        <InputNumber
                            min={1000}
                            step={100}
                            value={animation?.timeLength}
                            style={{ width: "100%" }}
                            onChange={(val) => setAnimation("timeLength", val)}
                        />
                    </Col>
                </Row>
            ) : (
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.speed")}</Col>
                    <Col span={12}>
                        <InputNumber
                            min={1}
                            max={2000}
                            step={10}
                            value={animation?.speed}
                            style={{ width: "100%" }}
                            onChange={(val) => setAnimation("speed", val)}
                        />
                    </Col>
                </Row>
            )}
            {isToken && (
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.frequency")}</Col>
                    <Col span={12}>
                        <InputNumber
                            min={100}
                            value={animation.frequency}
                            style={{ width: "100%" }}
                            onChange={(val) => setAnimation("frequency", val)}
                        />
                    </Col>
                </Row>
            )}
            {animation.point !== "rect" && (
                <Row align="middle" justify="center">
                    <Col span={8}>{sizeLabel}</Col>
                    <Col span={10}>
                        <Slider
                            min={1}
                            max={12}
                            step={1}
                            value={animation?.r}
                            onChange={(val) => setAnimation("r", val)}
                        />
                    </Col>
                    <Col span={2}>
                        <div className="result">{animation.r}</div>
                    </Col>
                </Row>
            )}
            {animation.point == "rect" && (
                <React.Fragment>
                    <Row align="middle" justify="center">
                        <Col span={8}>{intl.get("general.rectangleWidth")}</Col>
                        <Col span={10}>
                            <Slider
                                min={1}
                                max={12}
                                step={1}
                                value={animation?.width}
                                onChange={(val) => setAnimation("width", val)}
                            />
                        </Col>
                        <Col span={2}>
                            <div className="result">{animation?.width}</div>
                        </Col>
                    </Row>
                    <Row align="middle" justify="center">
                        <Col span={8}>
                            {intl.get("general.rectangleHeight")}
                        </Col>
                        <Col span={10}>
                            <Slider
                                min={1}
                                max={12}
                                step={1}
                                value={animation?.height}
                                onChange={(val) => setAnimation("height", val)}
                            />
                        </Col>
                        <Col span={2}>
                            <div className="result">{animation?.height}</div>
                        </Col>
                    </Row>
                </React.Fragment>
            )}
        </div>
    );
};
