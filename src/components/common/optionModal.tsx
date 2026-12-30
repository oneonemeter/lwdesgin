import { Cell } from "@antv/x6";
import { Select, Modal, InputNumber, Table, Input, message } from "antd";
import { clone, cloneDeep } from "lodash";
import { useState, useEffect } from "react";
import type { IndicatorLightPatternValue } from "/@/interface/indicatorLight";
import { translate } from "/@/utils/translate";
interface IProps {
    attr: IndicatorLightPatternValue;
    visible: boolean;
    onChange: (attr: IndicatorLightPatternValue) => void;
}
const OptionModal = (props: IProps) => {
    const [attr, setAttr] = useState(() => cloneDeep(props.attr));
    const { Option } = Select;
    useEffect(() => {
        setAttr(cloneDeep(props.attr));
    }, [props.attr]);
    const selectList = attr?.bindingTypes?.map((type, index) => {
        return (
            <Option value={type} key={index}>
                {type}
            </Option>
        );
    });
    const booleanArr = ["true", "false"];

    const booleanElement = booleanArr.map((boolean) => {
        return (
            <Option value={boolean} key={boolean}>
                {boolean}
            </Option>
        );
    });
    const currentTypeElement = (index) => {
        if (typeof attr.value === "number") {
            return (
                <>
                    <InputNumber
                        style={{ width: 70, marginRight: 10 }}
                        value={attr.options[index][0]}
                        onChange={(sign) => {
                            const copyAttr = Object.assign({}, attr);
                            copyAttr.options[index][0] = sign;
                            if (sign > copyAttr.options[index][1]) {
                                copyAttr.options[index][1] = sign;
                            }
                            setAttr(copyAttr);
                        }}

                    //    max={attr.options[index][1]}
                    />
                    <InputNumber
                        style={{ width: 70 }}
                        value={attr.options[index][1]}
                        onChange={(val) => {
                            const copyAttr = Object.assign({}, attr);
                            copyAttr.options[index][1] = val;
                            if (val < copyAttr.options[index][0]) {
                                copyAttr.options[index][0] = val;
                            }
                            setAttr(copyAttr);
                        }}
                    //  min={attr.options[index][0]}
                    />
                </>
            );
        }
        if (typeof attr.value === "boolean") {
            return (
                <Select
                    value={String(attr.options[index])}
                    style={{ width: 100 }}
                    onChange={(val) => {
                        const copyAttr = Object.assign({}, attr);
                        let value: boolean = true;
                        if (val !== "true") value = false;
                        copyAttr.options[index] = value;
                        setAttr(copyAttr);
                    }}
                >
                    {booleanElement}
                </Select>
            );
        }
    };
    const optionsElement = attr?.labelData.map((option, index) => {
        return {
            key: index,
            dataValue: attr?.labelData[index],
            dataType: index,
            correspondingWords:
                attr?.correspondingWords !== undefined
                    ? attr.correspondingWords[index]
                    : "",
        };
    });
    const changeType = (type) => {
        if (type == "number") {
            let numOptions;
            if (typeof attr.options[0] !== "number") {
                numOptions = attr.options.map((option) => {
                    return [0, 0];
                });
            }
            setAttr({
                ...attr,
                dataType: "number",
                value: Number(attr.value),
                options: numOptions,
            });
        }
        if (type == "boolean") {
            let booleanOptions;
            if (typeof attr.options[0] !== "number") {
                booleanOptions = attr.options
                    .map((option, idx) => {
                        return Boolean(idx);
                    })
                    .slice(0, 2);
            }
            setAttr({
                ...attr,
                dataType: "boolean",
                value: Boolean(attr.value),
                options: booleanOptions,
                colorData: attr.colorData?.slice(0, 2),
                correspondingWords: attr.correspondingWords?.slice(0, 2),
                labelData: attr.labelData.slice(0, 2),
                imgData: attr.imgData?.slice(0, 2),
            });
        }
    };

    const changeWords = (e, record) => {
        if (!attr?.correspondingWords) return;
        const copyAttr = Object.assign({}, attr);
        copyAttr?.correspondingWords &&
            (copyAttr.correspondingWords[record.key] = e.target.value);
        setAttr(copyAttr);
    };
    const columns = () => {
        const colorModelWord = {
            title: translate("common.correspondingText"),
            dataIndex: "correspondingWords",
            render(_, record) {
                return (
                    <Input
                        maxLength={32}
                        value={
                            attr?.correspondingWords &&
                            attr.correspondingWords[record.key]
                        }
                        onChange={(e) => changeWords(e, record)}
                    />
                );
            },
        };
        const commonColumns = [
            {
                title: translate("common.component.columnsTitle"),
                dataIndex: "dataValue",
            },
            {
                title: (
                    <>
                        {translate("chart.indicator.dataType")}
                        <Select
                            style={{ width: "100px" }}
                            value={typeof attr.value}
                            onChange={(type) => changeType(type)}
                        >
                            {selectList}
                        </Select>
                    </>
                ),
                dataIndex: "dataType",
                render: (index) => currentTypeElement(index),
            },
        ];
        return attr.currentPattern == "indicator.pattern.color"
            ? [...commonColumns, colorModelWord]
            : commonColumns;
    };
    const checkedBooleanSelect = (): boolean => {
        if (attr.dataType === "boolean") {
            const trueOption = attr.options.filter(
                (option) => option !== false
            );
            const falseOption = attr.options.filter(
                (option) => option !== true
            );
            if (trueOption.length > 1 || falseOption.length > 1) {
                message.error(translate("validation.booleanSingleMatch"));
                return false;
            }
        }
        return true;
    };

    return (
        <Modal
            width={600}
            title={translate("common.component.option")}
            style={{ top: 20 }}
            open={props.visible}
            mask={{ closable: false }}
            okText={translate("system.confirm")}
            cancelText={translate("system.cancel")}
            onOk={() => {
                if (!checkedBooleanSelect()) return;
                props.onChange(attr);
            }}
            onCancel={() => {
                props.onChange(props.attr);
                setAttr(cloneDeep(props.attr));
            }}
        >
            {translate("chart.indicator.value")}
            {String(attr.value)}
            <Table
                columns={columns()}
                dataSource={optionsElement}
                pagination={{ pageSize: 7, hideOnSinglePage: true }}
            />
        </Modal>
    );
};

export { OptionModal };
