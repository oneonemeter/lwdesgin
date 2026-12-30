import React, { useEffect, useState, useRef } from "react";
import { Row, Col } from "/@/components/common/Grid";
import { Slider, Select, Switch, Divider, InputNumber } from "antd";
import intl from "react-intl-universal";
import { Edge } from "@antv/x6";
import { DebouncedColor } from "../../../common/inputColor";
import EditorGraph from "../../graph";
import { translate } from "/@/utils/translate";
import BindOption from "/@/components/common/bindOption";
import type { commonConfig, DataType } from "/@/interface/bindConfig";

export interface Animation {
    value: boolean | number;
    point: string;
    pointcolor: string;
    r: number;
    x: number;
    y: number;
    width: number;
    height: number;
    frequency: number;
    timeLength: number;
    config?: LooseObject;
    dataType?: string;
}

const defaultObj: Animation = {
    value: false,
    point: "circle",
    pointcolor: "#e14689",
    r: 2,
    x: -2,
    y: -1.5,
    width: 4,
    height: 3,
    frequency: 500,
    timeLength: 4000,
    config: {
        noCR: true,
        scopeCR: true,
        behavior: "switch",
        condition: [true],
        boolValue: [true, false],
        switchLabel: [translate("animation.on")]
    },
    dataType:"boolean",
};

export const AnimationEdge = (props) => {
    const { id } = props;
    const { Option } = Select;
    const edgeRef = useRef<Edge | undefined>(undefined);
    const [animation, setAnimations] = useState<Animation>(EditorGraph.graph?.getCellById(props.id)?.data?.values?.animation || defaultObj);

    useEffect(() => {
        const cellView = EditorGraph.graph?.findViewByCell(id);
        if (cellView && cellView.isEdgeView()) edgeRef.current = cellView.cell;
        const data: LooseObject = edgeRef.current?.getData();
        if (data?.values?.animation) {
            setAnimations(data.values.animation);
        } else {
            setAnimations(defaultObj);
        }
    }, [id]);

    useEffect(() => {
        if (!animation) return;
        edgeRef.current?.setData({ values: { animation } }, { silent: true });
    }, [animation]);

    const setAnimation = (key: string, val: LooseValue) => {
        setAnimations((prev) => ({
            ...prev,
            [key]: val,
        }));
    };

    const isShow = (checked: boolean) => setAnimation("value", checked);
    const onPointChange = (val: string) => setAnimation("point", val);
    const onsetRChange = (val: number) => setAnimation("r", val);
    const onPointColorChange = (val: string) => setAnimation("pointcolor", val);
    const onsetWidthChange = (val: number) => setAnimation("width", val);
    const onsetHeightChange = (val: number) => setAnimation("height", val);
    const onsetFrequency = (val: number | null) => setAnimation("frequency", val);
    const onsetTimeLength = (val: number | null) => setAnimation("timeLength", val);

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
                {/* {animation.dataType == "boolean" && <Switch
                        style={{ margin: "5px 10px 0 0" }}
                        checked={animation.value}
                        onClick={(e)=>{
                            isShow(e);
                        }}
                    />} */}
                    <BindOption
                        value={animation.value}
                        dataType={animation?.dataType as DataType}
                        config={(animation?.config ||  {
                            noCR: true,
                            scopeCR: true,
                            behavior: "switch",
                            condition: [true],
                            boolValue: [true, false],
                switchLabel: [translate("animation.on")]
                        }) as commonConfig}
                        onValueChange={(value)=>{
                            setAnimation('value',value)
                        }}
                        onChange={(config, dataType) => {
                            if (dataType == 'boolean') {
                                setAnimations({
                                    ...animation,
                                    value:Boolean(animation.value),
                                    config,
                                    dataType,
                                })
                            }
                            if (dataType == 'number') {
                                setAnimations({
                                    ...animation,
                                    value: Number(animation.value),
                                    config,
                                    dataType,
                                })
                            }
                        }}
                    />
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.effectMovement")}</Col>
                <Col span={12}>
                    <Select
                        style={{ width: "100%" }}
                        value={animation.point}
                        onChange={onPointChange}
                    >
                        <Option value="circle">
                            {intl.get("general.dot")}
                        </Option>
                        <Option value="rect">
                            {intl.get("general.rectangular")}
                        </Option>
                    </Select>
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.movementColor")}</Col>
                <Col span={12}>
                    <DebouncedColor
                        value={animation.pointcolor}
                        style={{ width: "100%" }}
                        onChange={onPointColorChange}
                    />
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.frequency")}</Col>
                <Col span={12}>
                    <InputNumber
                        min={100}
                        value={animation.frequency}
                        style={{ width: "100%" }}
                        onChange={onsetFrequency}
                    />
                </Col>
            </Row>
            <Row align="middle" justify="center">
                <Col span={8}>{intl.get("general.timeLength")}</Col>
                <Col span={12}>
                    <InputNumber
                        min={1000}
                        value={animation?.timeLength}
                        style={{ width: "100%" }}
                        onChange={onsetTimeLength}
                    />
                </Col>
            </Row>
            {animation.point == "circle" && (
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.dotSize")}</Col>
                    <Col span={10}>
                        <Slider
                            min={1}
                            max={12}
                            step={1}
                            value={animation?.r}
                            onChange={onsetRChange}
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
                                onChange={onsetWidthChange}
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
                                onChange={onsetHeightChange}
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
