import { translate } from "/@/utils/translate";
import { IProps } from "/@/interface/indicatorLight";
import { useEffect, useState } from "react";

const handleNumOptions = (numOptions: Array<Array<number>>, value: number) => {
    let index = -1;
    numOptions.forEach((option, idx) => {
        if (value >= option[0] && value <= option[1]) {
            index = idx; //返回最后一个符合要求值
        }
    });
    return index;
};

const IndicatLight = (props: IProps) => {
    const { values, node } = props.config;
    // 旧工程或异常节点可能缺少 pattern，先兜底避免拖动时直接崩溃。
    const pattern = (values.pattern ?? {}) as typeof values.pattern;
    const isImgModel = (() => {
        return pattern.currentPattern === "indicator.pattern.image";
    })();
    const isColorModel = (() => {
        return pattern.currentPattern === "indicator.pattern.color";
    })();
    const [borderRadius, setBorderRadius] = useState("50%");
    const shapeCurrent = pattern.shapes?.current;
    useEffect(() => {
        if (shapeCurrent === "indicator.shape.circle") {
            setBorderRadius("50%");
        }
        if (shapeCurrent === "indicator.shape.rectangle") {
            setBorderRadius("15%");
        }
    }, [shapeCurrent]);

    if (isImgModel) {
        let idx = -1;
        if (pattern.dataType === "boolean") {
            idx = pattern?.options?.findIndex((option) => {
                if (option == pattern.value) return true;
                else return false;
            });
        }

        if (pattern.dataType === "number") {
            idx = pattern?.options?.findIndex((option) => {
                if (option == pattern.value) return true;
                else return false;
            });
            const index = handleNumOptions(pattern.options as number[][], Number(pattern.value));
            index !== -1 && (idx = index);
        }

        if (idx == -1) {
            return (
                <div
                    style={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                    }}
                >
                    <img
                        style={{
                            maxWidth: "90%",
                            maxHeight: "90%",
                        }}
                        src={pattern?.imgData ? pattern?.imgData[0] : ""}
                    />
                </div>
            ); //<span>{translate("chart.indicator.warning")}</span>;
        } else
            return (
                <div
                    style={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                    }}
                >
                    <img
                        style={{
                            maxWidth: "90%",
                            maxHeight: "90%",
                        }}
                        src={pattern?.imgData ? pattern?.imgData[idx] : ""}
                    />
                </div>
            );
    }

    if (isColorModel) {
        let idx = -1;

        if (pattern.dataType === "boolean") {
            idx = pattern?.options?.findIndex((option) => {
                if (option == pattern.value) return true;
                else return false;
            });
        }

        if (pattern.dataType === "number") {
            idx = pattern?.options?.findIndex((option) => {
                if (option == pattern.value) return true;
                else return false;
            });

            const index = handleNumOptions(pattern.options as number[][], Number(pattern.value));
            index !== -1 && (idx = index);
        }
        if (idx == -1) {
            const size = node.size();
            return (
                <div
                    style={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                    }}
                >
                    <div
                        style={{
                            width: "100%",
                            height: "100%",
                            textAlign: "center",
                            lineHeight: `${size.height}px`,
                            fontSize: 18,
                            borderRadius: borderRadius,
                            background: pattern?.colorData
                                ? pattern?.colorData[0]
                                : "none",
                            overflow: "hidden",
                            color: "white",
                        }}
                    >
                        {pattern?.correspondingWords &&
                            pattern.correspondingWords[0]}
                    </div>
                </div>
            ); //<span>{translate("chart.indicator.warning")}</span>;
        } else {
            const size = node.size();
            return (
                <div
                    style={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                    }}
                >
                    <div
                        style={{
                            width: "100%",
                            height: "100%",
                            textAlign: "center",
                            lineHeight: `${size.height}px`,
                            fontSize: 18,
                            borderRadius: borderRadius,
                            background: pattern?.colorData
                                ? pattern?.colorData[idx]
                                : "none",
                            overflow: "hidden",
                            color: "white",
                        }}
                    >
                        {pattern?.correspondingWords &&
                            pattern.correspondingWords[idx]}
                    </div>
                </div>
            );
        }
    }
    return <></>;
};

export { IndicatLight };
