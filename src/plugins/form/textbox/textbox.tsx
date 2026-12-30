import React from "react";
import { Input } from "antd";
import { useEffect, useState } from "react";
import { getFontFamily } from "/@/utils/fontFamily";
import { isRuntimeMode } from "/@/utils/runtimeMode";

export default function TextboxAttr(props) {
    const { data, node } = props;
    data.cellId = node.id;
    // 编辑器内双击进入编辑、失焦退出；预览（运行时）下直接可编辑
    const [editing, setEditing] = useState(false);
    const runtime = isRuntimeMode();
    const editable = editing || runtime;
    const {
        disabled,
        textValue,
        fontSize,
        color,
        border,
        fill,
        background,
        content,
        fontFamily,
        fontWeight,
        align,
    } = data.values;
    const hasBorder = border ? "1px solid black" : "none";
    const hasFill = fill ? "transparent" : background;
    const position = node.position();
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
    const editText = (e) => {
        node.setData({
            values: {
                textValue: e.target.value,
            },
        });
    };
    // 处理是否显示
    const opacityValue = disabled ? 1 : 0;

    const enterBlur = (e) => {
        e.target.blur();
    };
    return (
        <>
            <div
                onDoubleClick={() => setEditing(true)}
                style={{
                    width: "100%",
                    height: "100%",
                    textAlign: "center",
                    opacity: opacityValue,
                    zIndex: 2,
                    cursor: editable ? "text" : "default",
                }}
            >
                <Input
                    id={node.id}
                    value={String(textValue ?? "") + String(content ?? "")}
                    onChange={editText}
                    onBlur={() => setEditing(false)}
                    onPressEnter={enterBlur}
                    readOnly={!editable}
                    tabIndex={editable ? 0 : -1}
                    style={{
                        // font-weight参数：
                        fontWeight: data.values.fontWeight
                            ? "bold"
                            : "normal",
                        // normal : 正常的字体。相当于number为400。声明此值将取消之前任何设置
                        // bold : 粗体。相当于number为700。也相当于b对象的作用
                        width: "100%",
                        height: "100%",
                        position: "fixed",
                        left: "0",
                        right: "0",
                        top: "0",
                        bottom: "0",
                        fontSize: `${fontSize ? fontSize : 18}px`,
                        backgroundColor: hasFill,
                        color: color ? color : "black",
                        pointerEvents: editable ? "auto" : "none",
                        cursor: editable ? "text" : "default",
                        border: hasBorder,
                        // marginTop: `${margin_Top}px`,
                        fontFamily: getFontFamily(fontFamily), //hasFontFamily,
                        textAlign:
                            data.values.align == "form.textbox.align.left"
                                ? "left"
                                : data.values.align == "form.textbox.align.right"
                                ? "right"
                                : "center",
                    }}
                    //   autoFocus
                />
            </div>
        </>
    );
}
