import type { CSSProperties } from "react";
import { IProps } from "/@/interface";
import { LineChart } from "./lineChart";
import { Location } from "/@/plugins/commonPlugins/location";

export const Line = (props: IProps) => {
    const { values } = props.changeData;
    const { title, titleColor, titleDirection, showTitle, selectAttr } = values;
    const titleVisible = showTitle !== false;
    const isHistory = selectAttr === "chart.line.mode.history";
    return (
        <div
            style={{
                width: "100%",
                height: "100%",
                position: "fixed",
                padding: "0px",
            }}
        >
            {titleVisible && (
                <h2
                    style={{
                        fontWeight: "bold",
                        color: String(titleColor ?? ""),
                        textAlign: Location(titleDirection) as CSSProperties["textAlign"],
                    }}
                >
                    {String(title ?? "")}
                </h2>
            )}
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    height: titleVisible ? "calc(100% - 60px)" : "100%",
                    marginBottom: "5px",
                }}
            >
                <LineChart
                    changeData={props.changeData}
                    isHistory={isHistory}
                />
            </div>
        </div>
    );
};
