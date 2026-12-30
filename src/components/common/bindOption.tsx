import React, { FC, useEffect, useMemo, useRef, useState } from "react";
import {
    Button,
    Input,
    InputNumber,
    message,
    Modal,
    Select,
    Table,
} from "antd";
import { SettingOutlined } from "@ant-design/icons";
import { commonConfig, DataType } from "/@/interface/bindConfig";
import { translate } from "/@/utils/translate";
import { cloneDeep, reject } from "lodash";
import { deepCopy } from "/@/utils";
type IbindOption = {
    value: boolean | number;
    config: commonConfig;
    showWay?: boolean;
    dataType: DataType;
    onChange?: (
        config: commonConfig,
        dataType: DataType,
        showWay?: boolean
    ) => void;
    onValueChange?: (value: boolean | number | string) => void;
};
const { Option } = Select;

const BindOption: FC<IbindOption> = (props) => {
    const [visible, setVisible] = useState(false);
    const [config, setConfigs] = useState<commonConfig>(
        props.config || ({ behavior: "switch", condition: [] } as commonConfig)
    );
    const [dataType, setDataType] = useState(props.dataType);
    const [showWay, setShowWay] = useState(props.showWay);
    const [oldProps, setOldProps] = useState<LooseObject>({});
    const [titleValue, setTitleValue] = useState<number | boolean | string>(
        props.value
    );
    const latestProps = useRef(props);
    latestProps.current = props;
    useEffect(() => {
        const current = latestProps.current;
        setOldProps(deepCopy(current));
        setDataType(current.dataType);
        setConfigs(
            current.config ||
                ({ behavior: "switch", condition: [] } as commonConfig)
        );
        setShowWay(current.showWay);
        setTitleValue(current.value);
    }, [visible]);
    const setConfig = (key: keyof commonConfig, value) => {
        if (visible) {
            setConfigs((prev) => {
                return {
                    ...prev,
                    [key]: value,
                };
            });
        }
    };
    const handleAdd = () => {
        if (config.behavior === "switch") {
            if (config.condition.length >= 2) {
                return message.error(translate("validation.maxLength2"));
            }
            if (!Array.isArray(config.boolValue))
                return message.error(translate("validation.typeError"));
            const boolValue = config.boolValue;
            const condition = config.condition as boolean[];

            condition.push(!condition[0]);
            boolValue.push(!boolValue[0]);
            setConfigs({
                ...config,
                boolValue,
                condition,
            });
        } else {
            if (!Array.isArray(config.label)) return message.error(translate("validation.typeError"));
            setConfigs({
                ...config,
                label: [...config.label, "label"],
                condition: [...(config.condition as number[][]), [0, 0]],
            });
        }
    };
    const changeScope = (value, record, index) => {
        const condition = [...config.condition];
        const copy = cloneDeep(condition[record.key]);
        copy[index] = value;
        condition[record.key] = copy;
        setConfig("condition", condition);
    };
    const changeLabel = (value, record) => {
        if (!config.label) return;
        const label = [...config.label];
        label[record.key] = value;
        setConfig("label", label);
    };
    const handleDelete = (record) => {
        const condition = [...config.condition];
        const label = config.label;
        const boolValue = config.boolValue;

        condition.splice(record.key, 1);
        label && label.splice(record.key, 1);
        boolValue && boolValue.splice(record.key, 1);
        setConfigs({
            ...config,
            label,
            boolValue,
            condition: condition as number[][] | boolean[],
        });
    };
    const changeDataType = (value) => {
        let condition, label;
        if (value === "boolean") {
            setTitleValue(Boolean(titleValue));
            condition = config.condition.splice(0, 2).map((_, index) => {
                return !index;
            });
            label = config.label?.splice(0, 2);
        } else if (value === "number") {
            setTitleValue(Number(titleValue));
            if (config.scopeCR) {
                condition = config.condition.map((_, index) => {
                    return [[1, 1]];
                });
            } else {
                condition = config.condition.map((_, index) => {
                    return [1, 1];
                });
            }

            label = config.label;
        }
        if (value != "string") {
            setConfigs({
                ...config,
                label,
                condition,
            });
        }
        setDataType(value);

        // if (props.onChange) {
        //   props.onChange(
        //     {
        //       ...config,
        //       label,
        //       condition,
        //     },
        //     value,
        //     showWay
        //   );
        // }
    };
    const changeShowWay = (value) => {
        let returnValue = true;
        if (value == "true") {
            returnValue = true;
        } else if (value == "false") {
            returnValue = false;
            if (dataType === "string") setDataType("number");
        }
        setShowWay(returnValue);
        // if (props.onChange) {
        //   props.onChange(config, dataType, returnValue);
        // }
    };
    const changeBooleanScope = (value, record) => {
        const condition = [...config.condition];
        condition[record.key] = value == "false" ? false : true;
        setConfig("condition", condition);
    };
    const changeScopeArr = (value, record, arrIndex, scopeindex) => {
        const condition = config.condition;
        const curScope = condition[record.key][arrIndex];
        if (curScope == null) return;
        curScope[scopeindex] = value;
        setConfig("condition", condition);
    };
    const compare = () => {
        const condition = config.condition;
        const arrOpen = condition[0] as LooseObject;
        new Promise((resolve, reject) => {
            let isClose = true; // 当所有都满足就关闭

            //   判断第一个输入框值要小于第二个输入框值
            for (let i = 0; i < arrOpen.length; i++) {
                if (arrOpen[i][1] < arrOpen[i][0]) {
                    message.warning(translate("validation.rangeOrder"));
                    isClose = false; // 不满足就置false
                    break;
                }
            }

            //   仅仅判断相交
            a: for (let i = 0; i < arrOpen.length - 1; i++) {
                // 如果相交，则终止循环
                for (let j = i + 1; j < arrOpen.length; j++) {
                    if (judgeTwoSectionsIsIntersect(arrOpen[i], arrOpen[j])) {
                        isClose = false; // 不满足就置false
                        message.warning(translate("validation.rangeOverlap"));
                        // 如果相交，直接全部终止循环
                        break a;
                    }
                }
            }
            if (isClose) {
                setVisible(false);
                // if (props.config !== config) {
                //   setConfigs(props.config);
                // }
                // setDataType(props.dataType);
                // if (props.onChange) props.onChange(config, dataType, showWay);
            }
        })
            .then()
            .catch(() => {});
        // 判断值是否属于该区间
    };

    // 判断俩区间是否相交
    function judgeTwoSectionsIsIntersect(section1, section2) {
        // 只需要判断，俩区间的最小值中的最大值 小于等于 俩区间最大值中的最小值，
        // 那么就相交

        // 俩区间的最小值中的最大值
        const maxInMins = Math.max(
            ...[Math.min(...section1), Math.min(...section2)]
        );
        // 俩区间的最大值中的最小值
        const minInMaxs = Math.min(
            ...[Math.max(...section1), Math.max(...section2)]
        );
        return maxInMins <= minInMaxs;
    }
    const scopeEl = (scope, record) => {
        if (dataType == "boolean") {
            return (
                <Select
                    style={{ width: "100px" }}
                    value={String(!!scope)}
                    onChange={(value) => changeBooleanScope(value, record)}
                >
                    <Option value={"false"}>false</Option>
                    <Option value={"true"}>true</Option>
                </Select>
            );
        }
        if (dataType == "number") {
            if (config.scopeCR) {
                return scope?.map((s, index) => {
                    return (
                        <div key={`scope${index}`}>
                            <InputNumber
                                style={{ width: 60, marginRight: 5 }}
                                value={s[0]}
                                onChange={(value) =>
                                    changeScopeArr(value, record, index, 0)
                                }
                            />
                            -
                            <InputNumber
                                style={{ width: 60, marginLeft: 5 }}
                                value={s[1]}
                                onChange={(value) =>
                                    changeScopeArr(value, record, index, 1)
                                }
                            />
                        </div>
                    );
                });
            } else {
                return (
                    <>
                        <InputNumber
                            style={{ width: 60, marginRight: 5 }}
                            value={scope[0]}
                            // max={scope[1]}
                            onChange={(value) => changeScope(value, record, 0)}
                        />
                        -
                        <InputNumber
                            style={{ width: 60, marginLeft: 5 }}
                            value={scope[1]}
                            //  min={scope[0]}
                            onChange={(value) => changeScope(value, record, 1)}
                        />
                    </>
                );
            }
        }
        return <></>;
    };

    const handleScope = (record, isdelete = false) => {
        const curConditionScope = config.condition[record.key];
        if (!Array.isArray(curConditionScope)) return;
        if (config.scopeCR && Array.isArray(curConditionScope)) {
            if (isdelete) {
                if (curConditionScope.length === 1)
                    return message.warning(translate("validation.rangeRequired"));
                (curConditionScope as number[][]).pop();
            } else {
                (curConditionScope as number[][]).push([0, 0]);
            }
        }
        const condition = config.condition;
        condition[record.key] = curConditionScope;
        setConfig("condition", condition);
    };
    const columns = [
        {
            title: <>{dataType === "boolean" ? translate("common.boolean") : translate("common.range")}</>,
            dataIndex: "scope",
            width: "40%",
            render: (scope, record) => {
                return scopeEl(scope, record);
            },
        },
        {
            title: translate("common.correspondingValue"),
            dataIndex: "label",
            width: "40%",
            render: (label, record) => {
                if (config.behavior === "switch") {
                    return (
                        <span>
                            {label == "false"
                                ? config.switchLabel
                                    ? config.switchLabel[1]
                                    : translate("common.hide")
                                : config.switchLabel
                                ? config.switchLabel[0]
                                : translate("common.show")}
                        </span>
                    );
                } else {
                    return (
                        <Input.TextArea
                            value={String(label)}
                            onChange={(e) =>
                                changeLabel(e.target.value, record)
                            }
                        />
                    );
                }
            },
        },
    ];
    if (!config.noCR && dataType != "boolean") {
        columns.push({
            title: translate("operation"),
            dataIndex: "",
            width: "20%",
            render: (_, record) => (
                <a onClick={() => handleDelete(record)}>{translate("general.tool.remove")}</a>
            ),
        });
    }
    if (config.scopeCR && dataType != "boolean") {
        columns.push({
            title: translate("common.rangeActions"),
            dataIndex: "scopeCR",
            width: "20%",
            render: (_, record) => {
                return (
                    <>
                        <a
                            onClick={() => handleScope(record)}
                            style={{ marginRight: "6px" }}
                        >
                            {translate("common.increase")}
                        </a>
                        <a onClick={() => handleScope(record, true)}>{translate("general.tool.remove")}</a>
                    </>
                );
            },
        });
    }
    const datasource = config.condition?.map((scope, index) => {
        if (dataType == "boolean") {
            return {
                key: index,
                scope,
                label:
                    config.behavior === "label"
                        ? String(config.label![index])
                        : String(config.boolValue![index]),
            };
        } else if (dataType == "number") {
            return {
                key: index,
                scope,
                label:
                    config.behavior === "label"
                        ? String(config.label![index])
                        : String(config.boolValue![index]),
            };
        } else {
            return {};
        }
    });

    //   const changeValue = (val) => {
    //     props.onValueChange && props.onValueChange(val);
    //   };

    const titleEl =
        typeof props.onValueChange === "function" ? (
            <div>
                {translate("common.component.option")}
                {translate("common.currentValueLabel")}
                {dataType == "boolean" ? (
                    <Select
                        style={{ width: "100px", marginLeft: "5px" }}
                        // value={String(props.value)}
                        // onChange={(val) => {
                        //   props.onValueChange!(Boolean(val)),
                        // }}
                        value={Number(titleValue)}
                        onChange={(val) => setTitleValue(val)}
                    >
                        <Option value={1}>true</Option>
                        <Option value={0}>false</Option>
                    </Select>
                ) : (
                    <InputNumber
                        style={{ width: "100px" }}
                        value={Number(titleValue)}
                        onChange={(val) => {
                            if (val != null) {
                                setTitleValue(val);
                            }
                        }}
                    />
                )}
            </div>
        ) : (
            `${translate("common.component.option")}
                ${translate("common.currentValue")}: ${String(props.value)}`
        );
    // }, [props.value]);

    return (
        <>
            <Button
                style={{ marginLeft: "2px", marginTop: "5px" }}
                icon={<SettingOutlined />}
                size="small"
                onClick={() => setVisible(!visible)}
            />
            <Modal
                destroyOnHidden
                mask={{ closable: false }}
                title={titleEl}
                open={visible}
                okText={translate("system.confirm")}
                cancelText={translate("system.cancel")}
                onCancel={() => {
                    setConfigs(oldProps.config || {});
                    setDataType(oldProps.dataType);
                    setShowWay(oldProps.showWay);
                    setTitleValue(oldProps.value);
                    setVisible(false);
                }}
                onOk={() => {
                    if (
                        dataType === "boolean" &&
                        config.condition[0] == config.condition[1]
                    ) {
                        return message.error(translate("validation.booleanRangeDuplicate"));
                    } else if (
                        dataType === "boolean" &&
                        config.condition[0] != config.condition[1]
                    ) {
                        setVisible(false);
                    }
                    if (dataType == "number") {
                        compare();
                        setVisible(false);
                    }
                    if (dataType == "string") {
                        setVisible(false);
                    }
                    if (props.onChange)
                        props.onChange(config, dataType, showWay);

                    if (props.onValueChange) {
                        if (props.dataType == "number") {
                            props.onValueChange(titleValue);
                        } else if (props.dataType == "boolean") {
                            props.onValueChange(Boolean(titleValue));
                        }
                    }
                }}
                // footer={false}
            >
                {!showWay && !config.noCR && dataType != "boolean" && (
                    <Button onClick={handleAdd}>{translate("common.add")}</Button>
                )}
                {showWay != undefined && (
                    <Select
                        style={{ width: "100px", margin: "0 5px" }}
                        value={String(showWay)}
                        onChange={changeShowWay}
                    >
                        <Option value="true">{translate("common.rawValue")}</Option>
                        <Option value="false">{translate("common.enum")}</Option>
                    </Select>
                )}
                <>
                    {translate("common.dataType")}
                    <Select
                        style={{ width: "100px", margin: "0 5px" }}
                        value={dataType}
                        onChange={changeDataType}
                    >
                        <Option value="number">number</Option>
                        <Option value="boolean">boolean</Option>
                        {showWay === true && (
                            <Option value="string">string</Option>
                        )}
                    </Select>
                </>
                {!showWay && (
                    <Table
                        columns={columns}
                        dataSource={datasource}
                        pagination={{ pageSize: 5, hideOnSinglePage: true }}
                    />
                )}
            </Modal>
        </>
    );
};

export default BindOption;
