import React, { useCallback, useState, CSSProperties, useRef } from "react";
import { SketchPicker } from "react-color";
import { useEffect } from "react";
import tinycolor from "tinycolor2";
interface IProps {
    value: string;
    onChange: (val) => void;
    style?: CSSProperties;
    disabled?: boolean;
    disableAlpha?: boolean;
}

/** 将数字或字符串尺寸统一转换为合法的 CSS 长度，避免 width: 72 这类无单位样式失效。 */
const toCssLength = (
    value: string | number | undefined,
    fallback: string
): string => {
    if (typeof value === "number" && Number.isFinite(value)) {
        return `${value}px`;
    }
    if (typeof value === "string" && value.trim()) {
        return value;
    }
    return fallback;
};

export const DebouncedColor = (props: IProps) => {
    const { disabled } = props;
    const [colorInputValue, setColorInputValue] = useState<
        string | tinycolor.Instance
    >(props.value);
    const [displayColorPicker, setDisplayColorPicker] = useState(false);
    const [position, setPosition] = useState({ right: 0, top: 0 });
    const colorInput = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (props.value !== colorInputValue) {
            setColorInputValue(props.value);
        }
    }, [props.value, colorInputValue]);
    const computePosition = useCallback(() => {
        if (colorInput.current) {
            /**
             * sketch picker
             * width: 200px
             * height: 337px
             */
            const DOMRect = colorInput.current.getBoundingClientRect();
            const { top, right, bottom, left, x, y, width, height } = DOMRect;
            const viewableWindowWidth = document.body.clientWidth;
            const viewableWindowHeight = document.body.clientHeight;

            setPosition((previous) => {
                const offset = {
                    ...previous,
                    right: viewableWindowWidth - x - 220,
                    top: bottom,
                };
                if (viewableWindowWidth - left < 220) {
                    offset.right += 220 - viewableWindowWidth + left;
                }
                if (viewableWindowHeight - bottom < 337) {
                    offset.top = top - 337;
                }
                return previous.right === offset.right &&
                    previous.top === offset.top
                    ? previous
                    : offset;
            });
        }
    }, []);
    useEffect(() => {
        computePosition();
    }, [computePosition, displayColorPicker]);
    const changeCompleteColor = (color) => {
        const value = tinycolor(color.rgb).toHex8String();
        props.onChange(value);
    };
    const changeColor = (color) => {
        const value = tinycolor(color.rgb).toHex8String();
        setColorInputValue(value);
    };
    const swatchWidth = toCssLength(props.style?.width, "36px");
    const swatchHeight = toCssLength(props.style?.height, "24px");

    return (
        <div ref={colorInput}>
            <div
                style={{
                    ...props.style,
                    width: swatchWidth,
                    height: swatchHeight,
                    padding: "8px 0",
                    borderRadius: "1px",
                    display: "inline-block",
                    cursor: "pointer",
                }}
                onClick={() => {
                    if (!disabled) {
                        setDisplayColorPicker(!displayColorPicker);
                    }
                }}
            >
                <div
                    style={{
                        width: "100%",
                        maxWidth: swatchWidth,
                        height: toCssLength(props.style?.height, "14px"),
                        borderRadius: "2px",
                        border: "1px solid black",
                        background: `${
                            (tinycolor(props.value) as tinycolor.Instance)
                                ?.toHex8String
                                ? (
                                      tinycolor(
                                          props.value
                                      ) as tinycolor.Instance
                                  ).toHex8String()
                                : props.value
                        }`,
                    }}
                />
            </div>
            {displayColorPicker ? (
                <div
                    style={{
                        position: "fixed",
                        zIndex: "10",
                        right: `${position.right}px`,
                        top: `${position.top}px`,
                    }}
                >
                    <div
                        style={{
                            position: "fixed",
                            top: "0px",
                            right: "0px",
                            bottom: "0px",
                            left: "0px",
                        }}
                        onClick={() => setDisplayColorPicker(false)}
                    />
                    <SketchPicker
                        presetColors={[
                            "#D0021B",
                            "#F5A623",
                            "#F8E71C",
                            "#8B572A",
                            "#7ED321",
                            "#417505",
                            "#BD10E0",
                            "#4A90E2",
                            "#50E3C2",
                            "#B8E986",
                            "#000000",
                            "#4A4A4A",
                            "#9B9B9B",
                            "#064066",
                            "#1D2D39",
                            "#07213A",
                            "#080D1C",
                            "#0F2B24",
                            "#FFFFFF",
                        ]}
                        disableAlpha={props.disableAlpha || false}
                        color={tinycolor(colorInputValue).toRgb()}
                        onChange={changeColor}
                        onChangeComplete={changeCompleteColor}
                    />
                </div>
            ) : null}
        </div>
    );
};
