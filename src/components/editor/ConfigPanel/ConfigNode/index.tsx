import { useEffect, useState, useRef } from "react";
import { Tabs, Divider, InputNumber, message } from "antd";
import EditorGraph from "../../graph";
import { Cell, Node } from "@antv/x6";
import intl from "react-intl-universal";
import { AnimationNode } from "./animation";
import { debounce } from "lodash";
import { EventNode } from "./event";
import { X6AttributePanel } from "/@/components/attrs/x6";
import { RuntimeNodeEditor } from "./RuntimeNodeEditor";
import {
    CustomDataEditor,
} from "./CustomDataEditor";
import { NODE_GEOMETRY_KEYS, NODE_STYLE_KEYS } from "./customData";
import {
    AttributeField,
    AttributeType,
} from "/@/components/attrs/core";
import { pluginManager } from "/@/plugin/manager";
import { translate } from "/@/utils/translate";


interface IProps {
    id: string;
}
interface NodeAttrs {
    fontSize: number;
    color: string;
    refHeight: number;
    refWidth: number;
    xPosiition: number;
    yPosiition: number;
    points: string;
    rotate: number;
}

const getPorts = (id: string) => {
    const container = document.getElementById("container");
    if (container != null) {
        const element = container.querySelector(`[data-cell-id="${id}"]`);
        if (element != null) {
            const ports = element.querySelectorAll(
                ".x6-port-body"
            ) as NodeListOf<SVGAElement>;
            return ports[0]?.style?.visibility == "visible" ? true : false;
        }
        return false;
    }
    return false;
};

const ConfigNode = (props: IProps) => {
    const { id } = props;
    const [cellName, setCellName] = useState<string>();
    const [attrs, setAttrs] = useState<NodeAttrs>({
        fontSize: 13,
        color: "rgba(0,0,0,0.85)",
        refHeight: 0,
        refWidth: 0,
        yPosiition: 0,
        xPosiition: 0,
        points: EditorGraph.graph.getCellById(id)?.attr("body/refPoints"),
        rotate: 0,
    });
    //defaultPorts
    const [ports, setPorts] = useState({});
    const cellRef = useRef<Cell | undefined>(undefined);
    useEffect(() => {
        const listener = ({ current: data }) => {
            setCellName(data?.cellName);
            setPorts({});
        };
        if (id) {
            const graph = EditorGraph.graph;
            const cell = graph?.getCellById(id);
            cell.on("change:data", listener);
            const points: string = cell.attr("body/refPoints");
            if (!cell || !cell.isNode()) {
                return;
            }
            cellRef.current = cell;
            setCellName(cell?.data?.cellName);
            setPorts(getPorts(id));

            const size = cell.size();
            const position = cell.position();
            setAttrs({
                fontSize: cell.attr("text/fontSize"),
                color: cell.attr("text/fill"),
                refHeight: size.height,
                refWidth: size.width,
                xPosiition: position.x,
                yPosiition: position.y,
                points: points,
                rotate: cell.getAngle(),
            });
        }
        return () => {
            const graph = EditorGraph.graph;
            const cell = graph?.getCellById(id);
            cell?.off("change:data", listener);
        };
    }, [id]);
    useEffect(() => {
        const graph = EditorGraph.graph;
        const cell = graph?.getCellById(id);
        const updateNode = debounce((e) => {
            setAttrs((prev) => ({
                ...prev,
                ["xPosiition"]: e.cell.toJSON().position?.x,
                ["yPosiition"]: e.cell.toJSON().position?.y,
                ["refWidth"]: e.cell.toJSON().size?.width,
                ["refHeight"]: e.cell.toJSON().size?.height,
                ["rotate"]: e.cell.toJSON()?.angle,
                //  ["moveable"]:!(e.cell.toJSON()?.data ? (e.cell.toJSON()?.data?.moveable==true || e.cell.toJSON()?.data?.moveable == undefined) : true),

            }));
        }, 100);
        graph.on("node:change:size", updateNode);
        graph.on("node:change:position", updateNode);
        graph.on("node:change:angle", updateNode);
        // graph.on("node:change:data",updateNode);
        cell?.on("change:data", updateNode);

        return () => {
            const graph = EditorGraph.graph;
            const cell = graph?.getCellById(id);
            updateNode.cancel();
            graph.off("node:change:size", updateNode);
            graph.off("node:change:position", updateNode);
            graph.off("node:change:angle", updateNode);
            cell?.off("change:data", updateNode);
        };
    }, [id]);


    const setAttr = (key: string, val: LooseValue) => {
        setAttrs((prev) => ({
            ...prev,
            [key]: val,
        }));
    };

    const onFontSizeChange = (val: number | null) => {
        setAttr("fontSize", val);
        cellRef.current!.attr("text/fontSize", val);
    };

    const onColorChange = (val: string) => {
        setAttr("color", val);
        cellRef.current!.attr("text/fill", val);
    };
    const onrefWidhtChange = (val) => {
        if (val) {
            setAttr("refWidth", val);
            const cell = cellRef.current as Node;
            const size = cell.size();
            cell.size(val, size.height);

        }
    };
    const onrefHeightChange = (val) => {
        if (val) {
            setAttr("refHeight", val);
            const cell = cellRef.current as Node;

            const size = cell.size();
            cell.size(size.width, val);
        }
    };
    const onrefXChange = (val) => {
        if (val || val == 0) {
            setAttr("xPosiition", val);
            const cell = cellRef.current as Node;
            const position = cell.position();
            cell.getChildren()?.forEach((child) => {
                if (!child.isNode()) return;
                const childPosition = child.position();
                const childNewX = val - (position.x - childPosition.x);
                child.position(childNewX, childPosition.y);
            });
            cell.position(val, position.y);
        }

    };
    const onrefYChange = (val) => {
        if (val || val == 0) {
            setAttr("yPosiition", val);
            const cell = cellRef.current as Node;
            const position = cell.position();
            cell.getChildren()?.forEach((child) => {
                if (!child.isNode()) return;
                const childPosition = child.position();
                const childNewY = val - (position.y - childPosition.y);
                child.position(childPosition.x, childNewY);
            });

            cell.position(position.x, val);
        }
    };
    //改变多边形坐标
    const changePoints = (val) => {
        setAttr("points", val);
        cellRef.current!.attr("body/refPoints", val);
    };
    const changeRotate = (val) => {
        setAttr("rotate", val);
        const cell = cellRef.current as Node;
        cell.rotate(val, { absolute: true });
    };
    const polygonField = () => (
        <AttributeField
            field={{
                key: "points",
                label: translate("editor.node.polygon"),
                type: AttributeType.Select,
                options: [
                    { value: "0,0 30,0 15,-19", label: translate("basic.triangle") },
                    { value: "0,0 30,0 30,30 0,30", label: translate("basic.quadrilateral") },
                    { value: "5,0 25,0 30,-15 15,-27 0,-15", label: translate("basic.Pentagon") },
                    { value: "15,0 42,0 57,15 42,30 15,30 0,15", label: translate("basic.hexagon") },
                    { value: "15,0 25,5 30,15 23,26 7,26 0,15 5,5", label: translate("basic.heptagon") },
                    { value: "1.414,0 3.414,0 4.828,1.414 4.828,3.414 3.414,4.828 1.414,4.828 0,3.414 0,1.414", label: translate("basic.octagon") },
                    { value: "5,0 8,1 10,4 9,8 7,10 3,10 1,8 0,4 2,1", label: translate("basic.nonagon") },
                    { value: "4,0 7,0 10,1 11,4 10,7 7,8 4,8 1,7 0,4 1,1", label: translate("basic.decagon") },
                ],
            }}
            value={attrs.points}
            onChange={changePoints}
        />
    );
    const cellNameBlur = (value: string) => {
        if (value.length == 0) {
            setCellName(cellRef.current?.data.cellName);
            message.error(intl.get("general.nodeName.none"));
        }
        else {
            const cell = EditorGraph.graph.getCells().find((cell) => {
                return cell != cellRef?.current && cell?.data?.cellName == value;
            });
            if (!cell) {
                //节点名称未重复
                if (cellRef.current!.data) {
                    cellRef.current!.data.cellName = value;
                    setCellName(value);
                } else {
                    cellRef.current.data = {
                        cellName: value == "" ? 45 : value,
                        values: {},
                    }
                }
            }
            else {
                setCellName(cellRef.current?.data?.cellName);
                message.error(intl.get("general.nodeName.duplicate"));
            }
        }
    };

    const applyCustomData = (data: Record<string, unknown>) => {
        const cell = cellRef.current;
        if (!cell) return;
        const fields = pluginManager.getAttributeFieldsByShape(cell.shape) ?? [];
        const fieldKeys = new Set(fields.map((field) => field.key));
        const geometryKeys = new Set<string>(NODE_GEOMETRY_KEYS);
        const editableCell = cell.data?.editable != null;
        const reservedKeys = new Set<string>([
            ...NODE_GEOMETRY_KEYS,
            ...(editableCell ? NODE_STYLE_KEYS : []),
            ...fields.map((field) => field.key),
            "customDataExtra",
        ]);

        const nextValues = { ...(cell.data?.values ?? {}) };
        let valuesChanged = false;
        const extraData: Record<string, unknown> = {};
        Object.entries(data).forEach(([key, value]) => {
            if (fieldKeys.has(key) && !geometryKeys.has(key)) {
                nextValues[key] = value;
                valuesChanged = true;
            } else if (!reservedKeys.has(key)) {
                extraData[key] = value;
            }
        });
        const baseData = cell.data ?? {};
        const nextData: LooseObject = { ...baseData };
        let dataChanged = false;
        if (valuesChanged) {
            nextData.values = nextValues;
            dataChanged = true;
        }
        const hasExtraData = Object.keys(extraData).length > 0;
        if (hasExtraData) {
            nextData.customDataExtra = extraData;
            dataChanged = true;
        } else if (baseData.customDataExtra !== undefined) {
            delete nextData.customDataExtra;
            dataChanged = true;
        }
        if (dataChanged) {
            if (cell.replaceData) {
                cell.replaceData(nextData);
            } else if (cell.setData) {
                cell.setData(nextData);
            }
        }

        if (typeof data.name === "string") {
            cellNameBlur(data.name.trim());
        }

        const isNumber = (value: unknown): value is number =>
            typeof value === "number" && Number.isFinite(value);
        if (isNumber(data.width)) onrefWidhtChange(data.width);
        if (isNumber(data.height)) onrefHeightChange(data.height);
        if (isNumber(data.x)) onrefXChange(data.x);
        if (isNumber(data.y)) onrefYChange(data.y);
        if (isNumber(data.rotation)) changeRotate(data.rotation);

        if (editableCell) {
            if (isNumber(data.fontSize)) onFontSizeChange(data.fontSize);
            if (typeof data.fontColor === "string") {
                onColorChange(data.fontColor);
            }
            if (typeof data.points === "string") changePoints(data.points);
        }
    };

    //是否显示port样式
    const showPorts = (e) => {
        const container = document.getElementById("container");
        const cell = cellRef.current as Node;
        if (container != null) {
            const element = container.querySelector(
                `[data-cell-id="${cell.id}"]`
            );
            if (element != null) {
                const ports = element.querySelectorAll(
                    ".x6-port-body"
                ) as NodeListOf<SVGAElement>;
                for (let i = 0, len = ports.length; i < len; i = i + 1) {
                    ports[i].style.visibility = e ? "visible" : "hidden";
                }
            }
        }
        if (e) {
            setPorts(true);
        } else {
            setPorts(false);
        }
    };

    const geometryCellStyle = {
        display: "flex",
        alignItems: "center",
        gap: 4,
        flex: "1 1 0",
        minWidth: 0,
    } as const;

    const geometryLabelStyle = {
        flex: "0 0 auto",
        fontSize: 12,
        lineHeight: "20px",
        whiteSpace: "nowrap",
        color: "var(--lw-text-color)",
    } as const;

    /** 尺寸与位置：两行紧凑布局（W/H 一行，X/Y/旋转 一行） */
    const renderGeometryFields = () => {
        const resolution = EditorGraph.appConfig.resolution;
        const inputStyle = { flex: "1 1 0", minWidth: 0, width: "100%" } as const;
        return (
            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    padding: "0 8px",
                    marginBottom: 6,
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <label style={geometryCellStyle} title="W">
                        <span style={geometryLabelStyle}>W</span>
                        <InputNumber
                            size="small"
                            controls={false}
                            min={1}
                            max={resolution.width}
                            value={attrs.refWidth}
                            onChange={onrefWidhtChange}
                            style={inputStyle}
                        />
                    </label>
                    <label style={geometryCellStyle} title="H">
                        <span style={geometryLabelStyle}>H</span>
                        <InputNumber
                            size="small"
                            controls={false}
                            min={1}
                            max={resolution.height}
                            value={attrs.refHeight}
                            onChange={onrefHeightChange}
                            style={inputStyle}
                        />
                    </label>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <label style={geometryCellStyle} title="X">
                        <span style={geometryLabelStyle}>X</span>
                        <InputNumber
                            size="small"
                            controls={false}
                            min={0}
                            max={resolution.width - attrs.refWidth}
                            value={Math.round(attrs.xPosiition * 100) / 100}
                            onChange={onrefXChange}
                            style={inputStyle}
                        />
                    </label>
                    <label style={geometryCellStyle} title="Y">
                        <span style={geometryLabelStyle}>Y</span>
                        <InputNumber
                            size="small"
                            controls={false}
                            min={0}
                            max={resolution.height - attrs.refHeight}
                            value={Math.round(attrs.yPosiition * 100) / 100}
                            onChange={onrefYChange}
                            style={inputStyle}
                        />
                    </label>
                    <label
                        style={geometryCellStyle}
                        title={translate("editor.node.rotation")}
                    >
                        <span style={geometryLabelStyle}>
                            {translate("editor.node.rotationShort")}
                        </span>
                        <InputNumber
                            size="small"
                            controls={false}
                            precision={1}
                            value={attrs.rotate || 0}
                            onChange={changeRotate}
                            style={inputStyle}
                        />
                    </label>
                </div>
            </div>
        );
    };
    return (
        <Tabs defaultActiveKey="1" centered items={[
            {
                key: "1",
                label: intl.get("general.facade"),
                children: (
                    <div
                        style={{
                            width: "100%",
                            boxSizing: "border-box",
                        }}
                    >
                        <Divider titlePlacement="start">
                            {intl.get("general.size_position")}
                        </Divider>
                        {renderGeometryFields()}
                        {/* <Row align="middle" justify="start" wrap={false}>
                        <Col span={2}></Col>
                        <Col span={5}>快速定位</Col>
                        <Col span={1}></Col>
                        <Col span={1}>
                        
                             <Tooltip
                                title={"水平居中"}
                            >
                                <a>
                                    <img
                                        src={`${prefix}/static/positionIcon/horizontally.png`}
                                        alt="水平居中"
                                        title="水平居中"
                                        height={15}
                                        width={15}
                                        onClick={() =>
                                            onrefXChange(960 - attrs.refWidth / 2)
                                        }
                                    />
                                </a>
                            </Tooltip>
                        </Col>
                        <Col span={1}></Col>
                        <Col span={1}>
                            <Tooltip
                                title={"垂直居中"}
                            >
                                <a>
                                    <img
                                        src={`${prefix}/static/positionIcon/verticalCenter.png`}
                                        alt="垂直居中"
                                        title="垂直居中"
                                        height={15}
                                        width={15}
                                        onClick={() =>
                                            onrefYChange(540 - attrs.refHeight / 2)
                                        }
                                    />
                                </a>
                            </Tooltip>
                        </Col>
                        <Col span={1}></Col>
                        <Col span={1}>
                            <Tooltip
                                title={"左对齐"}
                            >
                                 <a>
                                    <img
                                        src={`${prefix}/static/positionIcon/alignLeft.png`}
                                        alt="左对齐"
                                        title="左对齐"
                                        height={15}
                                        width={15}
                                        onClick={() => onrefXChange(0)}
                                    />
                                </a>
                            </Tooltip>
                        </Col>
                        <Col span={1}></Col>
                        <Col span={1}>
                            <Tooltip
                                title={"右对齐"}
                            >
                                <a>
                                    <img
                                        src={`${prefix}/static/positionIcon/alignRight.png`}
                                        alt="右对齐"
                                        title="右对齐"
                                        height={15}
                                        width={15}
                                        onClick={() =>
                                            onrefXChange(1920 - attrs.refWidth)
                                        }
                                    />
                                </a>
                            </Tooltip>
                        </Col>
                        <Col span={1}></Col>
                        <Col span={1}>
                            <Tooltip
                                title={"上对齐"}
                            >
                            <a>
                                <img
                                    src={`${prefix}/static/positionIcon/alignUp.png`}
                                    alt="上对齐"
                                    title="上对齐"
                                    height={15}
                                    width={15}
                                    onClick={() => onrefYChange(0)}
                                    />
                            </a>
                            </Tooltip>
                        </Col>
                        <Col span={1}></Col>
                        <Col span={5}>
                            <Tooltip
                                title={"下对齐"}
                            >
                                <a>
                                    <img
                                        src={`${prefix}/static/positionIcon/alignDown.png`}
                                        alt="下对齐"
                                        title="下对齐"
                                        height={15}
                                        width={15}
                                        onClick={() =>
                                            onrefYChange(1080 - attrs.refHeight)
                                        }
                                    >
                                    </img>
                                </a>
                            </Tooltip>
                        </Col>
                    </Row>
                    <Row align="middle" justify="start" wrap={false}>
                        <Col span={2}></Col>
                        <Col span={4}>连接</Col>
                        <Col span={5}>
                            <Switch
                                checked={ports}
                                onChange={(e) => {
                                    showPorts(e);
                                }}
                            ></Switch>
                        </Col>
                    </Row> */}
                        {cellRef.current != null && (
                            <div>
                                <Divider titlePlacement="start">
                                    {intl.get("general.data")}
                                </Divider>
                                <AttributeField
                                    field={{
                                        key: "cellName",
                                        label: intl.get("general.nodeName"),
                                        type: AttributeType.TextInput,
                                        maxLength: 30,
                                    }}
                                    value={cellName ?? ""}
                                    onChange={(value) => {
                                        setCellName(String(value ?? "").trim());
                                    }}
                                    onBlur={() => {
                                        cellNameBlur((cellName ?? "").trim());
                                    }}
                                />
                                {cellRef.current?.data?.editable != null && (
                                    <>
                                        <AttributeField
                                            field={{
                                                key: "fontSize",
                                                label: intl.get("general.cell.fontSize"),
                                                type: AttributeType.NumberInput,
                                                min: 1,
                                                max: 100,
                                            }}
                                            value={attrs.fontSize}
                                            onChange={(value) =>
                                                onFontSizeChange(value as number | null)
                                            }
                                        />
                                        <AttributeField
                                            field={{
                                                key: "fontColor",
                                                label: intl.get("general.cell.fill"),
                                                type: AttributeType.ColorInput,
                                            }}
                                            value={attrs.color}
                                            onChange={(value) =>
                                                onColorChange(String(value ?? ""))
                                            }
                                        />
                                    </>
                                )}
                                {cellRef.current?.data?.isPolygon != null && polygonField()}
                                {(() => {
                                    const cell = cellRef.current;
                                    const fields =
                                        pluginManager.getAttributeFieldsByShape(
                                            cell?.shape ?? ""
                                        ) ?? [];
                                    if (!cell) return null;
                                    return (
                                        <>
                                            {fields.length ? (
                                                <X6AttributePanel
                                                    cell={cell}
                                                    fields={fields}
                                                />
                                            ) : null}
                                            <CustomDataEditor
                                                cell={cell as Node}
                                                fields={fields}
                                                onChange={applyCustomData}
                                                refreshKey={cellName}
                                            />
                                        </>
                                    );
                                })()}


                            </div>

                        )}
                        <div style={{ height: "5px" }}></div>
                    </div>
                )
            },
            {
                key: "2",
                label: intl.get("general.animationProp"),
                children: <AnimationNode id={id} />
            },
            {
                key: "3",
                label: intl.get("general.scriptProp"),
                children: <EventNode id={id} />
            },
            {
                key: "4",
                label: translate("runtime.tab.interaction"),
                children: <RuntimeNodeEditor id={id} />
            }
        ]}>
        </Tabs>
    );
};
export { ConfigNode };
