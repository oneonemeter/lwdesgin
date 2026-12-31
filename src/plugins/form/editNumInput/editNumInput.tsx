import React, { useState } from "react";
import { InputNumber, Popconfirm } from "antd";
import { useEffect } from "react";
import { translate } from "/@/utils/translate";
import { isRuntimeMode } from "/@/utils/runtimeMode";


export default function EditNumInputAttr(props) {
    const { values, node } = props;
    node.data.cellId = node.id;
    const {
        numValue,
        fontSize,
        color,
        border,
        fill,
        background,
        disabled,
        confirm,
        mininput,
        maxinput,
    } = values;
    const hasBorder = border ? "1px solid black" : "none";
    const hasFill = fill ? "transparent" : background;
    const [open, setOpen] = useState(false);
    const [lastValue, setLastValue] = useState(numValue);
    const [focus, setFocus] = useState(false);
    // 编辑器内双击进入编辑、失焦退出；预览（运行时）下直接可编辑
    const [editing, setEditing] = useState(false);
    const runtime = isRuntimeMode();
    const editable = editing || runtime;

    const editNum = (value) => {
        setLastValue(value);
        // node.setData({
        //     values: {
        //         numValue: {
        //             value: value,
        //         },
        //     },
        // });
    };
    const position = node.position();
    useEffect(() => {
        const thisInput = document.getElementById(node.id);
        if (thisInput?.style) {
            thisInput.style.color = color;
        }
    }, [color, node.id]);

    useEffect(() => {
        if (!focus) setLastValue(numValue);
    }, [focus, numValue]);

    useEffect(() => {
        const thisInput = document.getElementById(node.id);
        thisInput && thisInput.blur();
    }, [node.id, position.x, position.y]);
    useEffect(() => {
        if (!editing || isRuntimeMode()) return;
        const thisInput = document.getElementById(node.id) as HTMLInputElement | null;
        thisInput?.focus();
        thisInput?.select();
    }, [editing, node.id]);
    // if (!numValue && numValue!=0) {
    //   numValue = "";
    // }
    const submitNum = (e) => {
        setEditing(false);
        setFocus(false);
        if (lastValue === null) return;

        if (confirm === true) {
            setOpen(true);
            return;
        }
        onConfirm();
    };

    const onConfirm = () => {
        setOpen(false);
        node.setData({
            values: {
                numValue: lastValue,
            },
        });
    };

    const loseFocus = (e) => {
        e.target.blur();
    };
    return (
        <div>
            <div
                onDoubleClick={() => setEditing(true)}
                style={{
                    width: "100%",
                    height: "100%",
                    //alignItems: "center",
                    textAlign: "center",
                    // verticalAlign: "middle",
                    position: "fixed",
                    cursor: editable ? "text" : "default",
                }}
            >
                <Popconfirm
                    placement="top"
                    title={translate("form.editNumInput.confirmReset")}
                    okText={translate("system.confirm")}
                    cancelText={translate("system.cancel")}
                    open={open && confirm}
                    onCancel={() => {
                        setOpen(false);
                        setLastValue(numValue);
                    }}
                    onConfirm={onConfirm}
                >
                    <InputNumber
                        id={node.id}
                        value={lastValue}
                        onChange={editNum}
                        onBlur={submitNum}
                        onFocus={() => setFocus(true)}
                        onPressEnter={loseFocus}
                        readOnly={!editable}
                        tabIndex={editable ? 0 : -1}
                        max={maxinput}
                        min={mininput}
                        style={{
                            width: "100%",
                            height: "100%",
                            fontSize: `${fontSize}px`,
                            backgroundColor: hasFill,
                            color: color,
                            border: hasBorder,
                            pointerEvents: editable ? "auto" : "none",
                            cursor: editable ? "text" : "default",
                            // marginTop: `${margin_Top}px`,
                        }}
                        // autoFocus
                    />
                </Popconfirm>
            </div>
        </div>
    );
}
