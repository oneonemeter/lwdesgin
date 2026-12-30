import React, { useEffect, useState, useRef, memo } from "react";
import { Row, Col } from "/@/components/common/Grid";
import { Divider, Select, Switch, InputNumber, Input } from "antd";
import { translate } from "/@/utils/translate";
import { Node } from "@antv/x6";
import { DebouncedColor } from "../../../common/inputColor";
import EditorGraph from "../../graph";
import {
    animationEffectsArr,
    needAmplitude,
    needColor,
    needLoop,
    needInterval,
    weakPosition,
} from "./animationOption";
import tinycolor from "tinycolor2";
import { commonConfig } from "/@/interface/bindConfig";
import BindOption from "/@/components/common/bindOption";
type IAnimationEffects = "upDown" | "leftRight" | "color" | "flashing";

export interface IAnimations {
    value: boolean | number;
    loopFor: boolean;
    effect: IAnimationEffects;
    interval: number;
    amplitude: number;
    color: string;
    soundUrl: string;
    soundSwitch: boolean;
    dataType: "boolean" | "number";
    config?: commonConfig;
}

export interface SoundData {
    value: boolean | number;
    loopFor: boolean;
    soundUrl: string;
    dataType: "boolean" | "number";
    config?: commonConfig;
}

const defaultOption: IAnimations = {
    value: false,
    loopFor: true,
    effect: "upDown",
    interval: 500,
    amplitude: 20,
    color: "#9BCD9B",
    soundUrl: "",
    soundSwitch: false,
    dataType: "boolean",
    config: {
        noCR: true,
        scopeCR: true,
        behavior: "switch",
        condition: [true],
        boolValue: [true, false],
        switchLabel: [translate("animation.on")],
    },
};

const defaultSoundData: SoundData = {
    value: false,
    loopFor: true,
    soundUrl: "",
    dataType: "boolean",
    config: {
        noCR: true,
        scopeCR: true,
        behavior: "switch",
        condition: [true],
        boolValue: [true, false],
        switchLabel: [translate("animation.on")],
    },
};

export const AnimationNode = (props) => {
    const { id } = props;
    const { Option } = Select;

    const nodeRef = useRef<Node | undefined>(undefined);
    const [animation, setAnimations] = useState<IAnimations>(
        EditorGraph.graph?.getCellById(props.id)?.data?.values?.animation ||
            defaultOption
    );
    const [soundData, setSoundDatas] = useState<SoundData>(
        EditorGraph.graph?.getCellById(props.id)?.data?.values?.soundData ||
            defaultSoundData
    );
    const [colorDisabled, setColorDisabled] = useState<boolean>();
    useEffect(() => {
        const cell = EditorGraph?.graph?.getCellById(id);
        if (cell?.isNode()) {
            nodeRef.current = cell;
            const prevData: LooseObject = nodeRef.current.getData();

            if (prevData?.values?.animation) {
                setAnimations(prevData.values.animation);
                setSoundDatas(prevData.values.soundData || defaultSoundData);
            } else {
                setAnimations(defaultOption);
                setSoundDatas(defaultSoundData);
            }
        }
        return () => {
            if (!cell) return;
            //离开动效属性配置页面时清空位置属性
            weakPosition.delete(cell);
            const childs = cell.getChildren();
            if (childs?.length) {
                childs.forEach((child: LooseObject) => {
                    weakPosition.delete(child);
                });
            }
        };
    }, [id]);

    const fillStops = nodeRef.current?.attr("body/fill/stops");
    const fillColorDisabled = Array.isArray(fillStops);
    useEffect(() => {
        setColorDisabled(fillColorDisabled);
        if (fillColorDisabled && animation.effect === "color") {
            setAnimations((previous) => ({
                ...previous,
                effect: defaultOption.effect,
            }));
        }
    }, [fillColorDisabled, animation.effect]);
    useEffect(() => {
        if (!animation || !soundData) return;
        nodeRef.current?.setData(
            { values: { animation, soundData } },
            { silent: true }
        );
    }, [animation, animation.value, soundData, soundData?.value]);

    const setAnimation = (keyName: string, value: LooseValue) => {
        setAnimations((prev) => ({
            ...prev,
            [keyName]: value,
        }));
    };
    const setSoundData = (keyName: string, value: LooseValue) => {
        setSoundDatas((prev) => ({
            ...prev,
            [keyName]: value,
        }));
    };
    const animationEffectsList = animationEffectsArr.map((effect) => {
        const disabled = effect.key == "color" ? colorDisabled : false;
        return (
            <Option disabled={disabled} value={effect.key} key={effect.key}>
                                {translate(effect.name)}
            </Option>
        );
    });

    return (
        <div
            style={{
                width: "100%",
                boxSizing: "border-box",
            }}
        >
            <Divider titlePlacement="start">
                {translate("general.animation")}
            </Divider>
            <Row align="middle" justify="center" gutter={[0, 5]}>
                <Col span={8}>{translate("general.playAnimation")}</Col>
                <Col span={12} style={{ display: "flex" }}>
                    {/* {animation.dataType == "boolean" && <Switch
                        style={{ margin: "5px 10px 0 0" }}
                        checked={typeof animation.value == "boolean"
                            ? animation.value
                            : Boolean(animation.value)}
                        onClick={(checked) => {
                            setAnimation('value',checked);
                        }}
                    />} */}
                    <BindOption
                        value={animation.value}
                        dataType={animation.dataType}
                        config={animation.config!}
                        onValueChange={(value) => {
                            setAnimation("value", value);
                        }}
                        onChange={(config, dataType) => {
                            if (dataType == "boolean") {
                                setAnimations({
                                    ...animation,
                                    value: Boolean(animation.value),
                                    config,
                                    dataType,
                                });
                            }
                            if (dataType == "number") {
                                setAnimations({
                                    ...animation,
                                    value: Number(animation.value),
                                    config,
                                    dataType,
                                });
                            }
                        }}
                    />
                </Col>
                {needLoop.includes(animation.effect) && (
                    <>
                        <Col span={8}>{translate("general.loopFor")}</Col>
                        <Col span={12}>
                            <Switch
                                checked={animation.loopFor}
                                onClick={(checked) =>
                                    setAnimation("loopFor", checked)
                                }
                            />
                        </Col>
                    </>
                )}
                <Col span={8}>{translate("general.animationEffects")}</Col>
                <Col span={12}>
                    <Select
                        style={{ width: "100px" }}
                        value={animation.effect}
                        onSelect={(val) => {
                            nodeRef.current?.setVisible(true);
                            setAnimation("effect", val);
                        }}
                    >
                        {animationEffectsList}
                    </Select>
                </Col>
                {needInterval.includes(animation.effect) && (
                    <>
                        <Col span={8}>{translate("general.animationTime")}</Col>
                        <Col span={12}>
                            <InputNumber
                                style={{ width: "100px" }}
                                value={animation.interval}
                                min={500}
                                onChange={(val) =>
                                    setAnimation("interval", val)
                                }
                            />
                            <span style={{ marginLeft: 5 }}>ms</span>
                        </Col>
                    </>
                )}

                {needAmplitude.includes(animation.effect) && (
                    <>
                        <Col span={8}>{translate("general.amplitude")}</Col>
                        <Col span={12}>
                            <InputNumber
                                style={{ width: "100px" }}
                                value={animation.amplitude}
                                min={0}
                                onChange={(val) =>
                                    setAnimation("amplitude", val)
                                }
                            />
                            <span style={{ marginLeft: 5 }}>px</span>
                        </Col>
                    </>
                )}
                {needColor.includes(animation.effect) && (
                    <>
                        <Col span={8}>{translate("general.color")}</Col>
                        <Col span={12}>
                            <DebouncedColor
                                disableAlpha
                                style={{ width: "100px" }}
                                value={
                                    Array.isArray(animation.color)
                                        ? animation.color[0]
                                        : animation.color
                                }
                                onChange={(val) =>
                                    setAnimation(
                                        "color",
                                        `#${tinycolor(val).toHex()}`
                                    )
                                }
                            />
                        </Col>
                    </>
                )}
            </Row>
            <Divider titlePlacement="start">{translate("general.sound")}</Divider>
            <Row align="middle" justify="center" gutter={[0, 5]}>
                <Col span={8}>{translate("general.soundSwitch")}</Col>
                <Col span={12} style={{ display: "flex" }}>
                    {/* {soundData.dataType == "boolean" && <Switch
                        style={{ margin: "5px 10px 0 0" }}
                        checked={typeof soundData.value == "boolean"
                            ? soundData.value
                            : Boolean(soundData.value)}
                        onClick={(checked) => {
                            setSoundData('value',checked);
                        }}
                    />} */}
                    <BindOption
                        value={soundData.value}
                        dataType={soundData.dataType}
                        config={soundData.config!}
                        onValueChange={(value) => {
                            setSoundData("value", value);
                        }}
                        onChange={(config, dataType) => {
                            if (dataType == "boolean") {
                                setSoundDatas({
                                    ...soundData,
                                    value: Boolean(soundData.value),
                                    config,
                                    dataType,
                                });
                            }
                            if (dataType == "number") {
                                setSoundDatas({
                                    ...soundData,
                                    value: Number(soundData.value),
                                    config,
                                    dataType,
                                });
                            }
                        }}
                    />
                </Col>
                <Col span={8}>{translate("general.soundUrl")}</Col>
                <Col span={12}>
                    <Input
                        style={{ width: "160px" }}
                        value={soundData?.soundUrl}
                        onChange={(e) =>
                            setSoundData("soundUrl", e.target.value)
                        }
                        placeholder={translate("event.httpsSupported")}
                    />
                </Col>
            </Row>
        </div>
    );
};
