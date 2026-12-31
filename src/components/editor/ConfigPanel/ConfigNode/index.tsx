import { useEffect, useState, useRef } from "react";
import { Row, Col } from "/@/components/common/Grid";
import { Tabs, Slider, Divider, InputNumber, Select, message, Switch, Tooltip } from "antd";
import EditorGraph from "../../graph";
import { Cell, Node } from "@antv/x6";
import intl from "react-intl-universal";
import { Debounced } from "/@/utils/debounced";
import { AnimationNode } from "./animation";
import { debounce } from "lodash";
import { EventNode } from "./event";
import { colorCache } from "./animationOption";
import { DebouncedColor } from "../../../common/inputColor";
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
    stroke: string;
    strokeWidth: number;
    fill: string;
    fontSize: number;
    color: string;
    refHeight: number;
    refWidth: number;
    xPosiition: number;
    yPosiition: number;
    fillPart2: string;
    fillPart3: string;
    points: string;
    selectVal: string;
    rectType: number;
    rotate: number;
    moveable?: boolean;
    //  edgeNum:number;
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
        stroke: "#5F95FF",
        strokeWidth: 1,
        fill: "rgba(95,149,255,0.05)",
        fontSize: 13,
        color: "rgba(0,0,0,0.85)",
        refHeight: 0,
        refWidth: 0,
        yPosiition: 0,
        xPosiition: 0,
        fillPart2: "rgba(95,14,255,0.05)",
        fillPart3: "rgba(95,14,255,0.05)",
        points: EditorGraph.graph.getCellById(id)?.attr("body/refPoints"),
        selectVal: "general.cell.body.fill",
        rectType: 0,
        rotate: 0,
        //  moveable:false,
        //  edgeNum:6,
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
            const a = cell.attr("body/fill/stops") as LooseObject[] | undefined;
            //const rectRx = cell.attr("body/rx");
            /*let reactTypeValue="直角";
            if(rectRx == 0){
                reactTypeValue="直角";
            }else if(rectRx == 15){
                reactTypeValue="圆角";
            }
            console.log(attrs.rectType);
            console.log(rectRx);*/
            // setAttr("rectType",reactTypeValue);
            if (a) {
                setAttrs({
                    stroke: cell.attr("body/stroke"),
                    strokeWidth: cell.attr("body/strokeWidth"),
                    fill: a[0]?.color?.toString()
                        ? a[0].color.toString()
                        : "rgba(95,14,255,0.05)",
                    fontSize: cell.attr("text/fontSize"),
                    color: cell.attr("text/fill"),
                    refHeight: size.height,
                    refWidth: size.width,
                    xPosiition: position.x,
                    yPosiition: position.y,
                    fillPart2: a[1]?.color.toString()
                        ? a[1].color.toString()
                        : "rgba(95,14,255,0.05)",
                    fillPart3: a[2]?.color.toString()
                        ? a[2].color.toString()
                        : "rgba(95,14,255,0.05)",
                    points: points,
                    selectVal: "general.cell.body.gradient",
                    rectType: cell.attr("body/rx"),
                    rotate: cell.getAngle(),
                    //moveable:!(cellRef.current?.data ? (cellRef.current!.data?.moveable==true || cellRef.current!.data?.moveable == undefined) : true),
                    //edgeNum:points.length,
                });
            } else {
                setAttrs({
                    stroke: cell.attr("body/stroke"),
                    strokeWidth: cell.attr("body/strokeWidth"),
                    fill: cell.attr("body/fill"),
                    fontSize: cell.attr("text/fontSize"),
                    color: cell.attr("text/fill"),
                    refHeight: size.height,
                    refWidth: size.width,
                    xPosiition: position.x,
                    yPosiition: position.y,
                    fillPart2: cell.attr("body/fill/stops"),
                    fillPart3: cell.attr("body/fill/stops/color"),
                    points: points,
                    selectVal: "general.cell.body.fill",
                    rectType: cell.attr("body/rx"),
                    rotate: cell.getAngle(),
                    //    moveable:!(cellRef.current?.data ? (cellRef.current!.data?.moveable==true || cellRef.current!.data?.moveable == undefined) : true),
                    // edgeNum:points.length,
                });
            }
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

    const onStrokeChange = (val: string) => {
        setAttr("stroke", val);
        cellRef.current!.attr("body/stroke", val);
    };

    const onStrokeWidthChange = (val: number) => {
        setAttr("strokeWidth", val);
        cellRef.current!.attr("body/strokeWidth", val);
    };

    const onOneColorChange = (val: string) => {
        cellRef.current!.attr("body/fill", val);
        setAttr("fill", val);
        cellRef.current && colorCache.set(cellRef.current, val);
    };
    const onFillChange = (val: string) => {
        cellRef.current!.attr("body/fill", {
            type: "linearGradient",
            stops: [{ offset: "20%", color: val }],
        });
        setAttr("fill", val);
    };
    const onFillChange1 = (val: string) => {
        //渐变色中间区域

        cellRef.current!.attr("body/fill", {
            type: "linearGradient",
            stops: [
                { offset: "20%", color: attrs.fill },
                /*{ offset: '20%', color: val },*/

                { offset: "50%", color: val },
            ],
        });
        setAttr("fillPart2", val);
    };
    const onFillChange2 = (val: string) => {
        //渐变色后端区域
        setAttr("fillPart3", val);
        cellRef.current!.attr("body/fill", {
            type: "linearGradient",
            stops: [
                { offset: "20%", color: attrs.fill },
                { offset: "50%", color: attrs.fillPart2 },
                { offset: "80%", color: val },
            ],
        });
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
    const debounced = new Debounced().debouncedChange;

    //改变多边形坐标
    const changePoints = (val) => {
        setAttr("points", val);
        cellRef.current!.attr("body/refPoints", val);
    };
    const polygonAttr = () => {
        return (
            <Row align="middle" justify="center" wrap={false}>
                <Col span={8}>{translate("editor.node.polygon")}</Col>
                <Col span={12}>
                    {/* <Input
                        type="text"
                        value={attrs.points}
                        style={{ width: "100%" }}
                        onChange={(e) =>
                            debounced(e, (val) => changePoints(val), 100)
                        }
                    /> */}
                    <Select
                        value={attrs.points}
                        onChange={(e) => {
                            changePoints(e);
                        }}
                    >
                        <Select.Option value={"0,0 30,0 15,-19"}>
                            {translate("basic.triangle")}
                        </Select.Option>
                        <Select.Option value={"0,0 30,0 30,30 0,30"}>
                            {translate("basic.quadrilateral")}
                        </Select.Option>
                        <Select.Option value={"5,0 25,0 30,-15 15,-27 0,-15"}>
                            {intl.get("basic.Pentagon")}
                        </Select.Option>
                        <Select.Option value={"15,0 42,0 57,15 42,30 15,30 0,15"}>
                            {translate("basic.hexagon")}
                        </Select.Option>
                        <Select.Option value={"15,0 25,5 30,15 23,26 7,26 0,15 5,5"}>
                            {translate("basic.heptagon")}
                        </Select.Option>
                        <Select.Option value={"1.414,0 3.414,0 4.828,1.414 4.828,3.414 3.414,4.828 1.414,4.828 0,3.414 0,1.414"}>
                            {translate("basic.octagon")}
                        </Select.Option>
                        <Select.Option value={"5,0 8,1 10,4 9,8 7,10 3,10 1,8 0,4 2,1"}>
                            {translate("basic.nonagon")}
                        </Select.Option>
                        <Select.Option value={"4,0 7,0 10,1 11,4 10,7 7,8 4,8 1,7 0,4 1,1"}>
                            {translate("basic.decagon")}
                        </Select.Option>
                    </Select>
                </Col>
            </Row>
        );
    };
    const showOff = (e) => {
        const val = e;
        setAttr("selectVal", val);
        if (val === "general.cell.body.fill")
            cellRef.current!.attr("body/fill", "rgba(95,14,255,0)");
    };
    const changeRect = (e) => {
        // let val = e.target.value;

        setAttr("rectType", e);
        const cell = cellRef.current as Node;
        cell.attr("body/rx", e);
        cell.attr("body/ry", e);
    };
    const showOneColor = () => {
        if (
            (attrs.selectVal ? attrs.selectVal : "general.cell.body.fill") ==
            "general.cell.body.fill"
        ) {
            return "inline";
        } else {
            return "none";
        }
    };
    const showFillColor = () => {
        if (
            (attrs.selectVal ? attrs.selectVal : "general.cell.body.fill") ==
            "general.cell.body.gradient"
        ) {
            return "inline";
        } else {
            return "none";
        }
    };
    const changeRotate = (val) => {
        setAttr("rotate", val);
        const cell = cellRef.current as Node;
        cell.rotate(val, { absolute: true });
    };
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

    const applyCustomFill = (value: unknown) => {
        const cell = cellRef.current;
        if (!cell) return;
        if (typeof value === "string") {
            onOneColorChange(value);
            setAttr("selectVal", "general.cell.body.fill");
            return;
        }
        if (value && typeof value === "object") {
            const fill = value as LooseObject;
            const stops = Array.isArray(fill.stops) ? fill.stops : [];
            cell.attr("body/fill", fill);
            if (stops.length) {
                setAttr("fill", String(stops[0]?.color ?? "rgba(95,14,255,0.05)"));
                setAttr("fillPart2", String(stops[1]?.color ?? "rgba(95,14,255,0.05)"));
                setAttr("fillPart3", String(stops[2]?.color ?? "rgba(95,14,255,0.05)"));
                setAttr("selectVal", "general.cell.body.gradient");
            }
        }
    };

    const applyCustomData = (data: Record<string, unknown>) => {
        const cell = cellRef.current;
        if (!cell) return;
        const fields = pluginManager.getAttributeFieldsByShape(cell.shape) ?? [];
        const fieldKeys = new Set(fields.map((field) => field.key));
        const geometryKeys = new Set<string>(NODE_GEOMETRY_KEYS);
        const styleKeys = new Set<string>(NODE_STYLE_KEYS);
        const hasStyle = cell.data?.editable != null;
        const reservedKeys = new Set<string>([
            ...NODE_GEOMETRY_KEYS,
            ...(hasStyle ? NODE_STYLE_KEYS : []),
            ...fields.map((field) => field.key),
            "customDataExtra",
        ]);

        const nextValues = { ...(cell.data?.values ?? {}) };
        let valuesChanged = false;
        const extraData: Record<string, unknown> = {};
        Object.entries(data).forEach(([key, value]) => {
            if (
                fieldKeys.has(key) &&
                !geometryKeys.has(key) &&
                !(hasStyle && styleKeys.has(key))
            ) {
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

        if (hasStyle) {
            if (typeof data.stroke === "string") onStrokeChange(data.stroke);
            if (isNumber(data.strokeWidth)) {
                onStrokeWidthChange(data.strokeWidth);
            }
            if (isNumber(data.fontSize)) onFontSizeChange(data.fontSize);
            if (typeof data.fontColor === "string") {
                onColorChange(data.fontColor);
            }
            if (isNumber(data.rectType)) changeRect(data.rectType);
            if (typeof data.points === "string") changePoints(data.points);
            if ("fill" in data) applyCustomFill(data.fill);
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
    const styleRect = () => {
        return (
            <div>
                <Row align="middle" justify="center">
                    <Col span={8}>{translate("config.node.rectStyle")}</Col>
                    <Col span={12}>
                        <Select
                            value={attrs.rectType ? attrs.rectType : 0}
                            onChange={changeRect.bind(this)}
                        >
                            <Select.Option value={0}>
                                {intl.get("general.cell.body.rect")}
                            </Select.Option>
                            <Select.Option value={15}>
                                {intl.get("general.cell.body.fillet")}
                            </Select.Option>
                        </Select>
                    </Col>
                </Row>
            </div>
        );
    };
    const styleAttr = () => {
        return (
            <div>
                <Divider titlePlacement="start">
                    {intl.get("general.style")}
                </Divider>
                {cellRef.current != null &&
                    cellRef.current.data != null &&
                    cellRef.current.data.editable != null &&
                    cellRef.current.data.isPolygon != null &&
                    polygonAttr()}
                {/* <Row align="middle" justify="center" wrap={false}>
                    <Col span={8}>旋转角度:</Col>
                    <Col span={12}>
                        <InputNumber
                            value={attrs.rotate}
                            onChange={changeRotate}
                        />
                    </Col>
                </Row> */}
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.cell.body.stroke")}</Col>
                    <Col span={12}>
                        <DebouncedColor
                            value={attrs?.stroke}
                            style={{ width: "100%" }}
                            onChange={onStrokeChange}
                        />
                    </Col>
                </Row>
                <Row align="middle" justify="center">
                    <Col span={8}>
                        {intl.get("general.cell.body.strokeWidth")}
                    </Col>
                    <Col span={10}>
                        <Slider
                            min={0}
                            max={5}
                            step={1}
                            value={attrs.strokeWidth}
                            onChange={onStrokeWidthChange}
                        />
                    </Col>
                    <Col span={2}>
                        <div className="result">{attrs.strokeWidth}</div>
                    </Col>
                </Row>
                <Row align="middle" justify="center">
                    <Col span={8}>
                        <Select
                            value={
                                attrs.selectVal
                                    ? attrs.selectVal
                                    : "general.cell.body.fill"
                            }
                            onChange={showOff.bind(this)}
                        >
                            <Select.Option value="general.cell.body.fill">
                                {intl.get("general.cell.body.fill")}
                            </Select.Option>
                            <Select.Option value="general.cell.body.gradient">
                                {intl.get("general.cell.body.gradient")}
                            </Select.Option>
                        </Select>
                    </Col>
                    <Col span={12} style={{ display: showOneColor() }}>
                        <DebouncedColor
                            value={attrs?.fill != "transparent" ? attrs?.fill : "#ffffffff"}
                            style={{ width: "100%" }}
                            onChange={onOneColorChange}
                        />
                    </Col>
                    <Col span={12} style={{ display: showFillColor() }}>
                        <DebouncedColor
                            value={attrs?.fill != "transparent" ? attrs?.fill : "#ffffffff"}
                            style={{ width: "100%" }}
                            onChange={onFillChange}
                        />
                        <DebouncedColor
                            value={attrs?.fillPart2 != "transparent" ? attrs?.fillPart2 : "#ffffffff"}
                            style={{ width: "100%" }}
                            onChange={onFillChange1}
                        />
                        <DebouncedColor
                            value={attrs?.fillPart3 != "transparent" ? attrs?.fillPart3 : "#ffffffff"}
                            style={{ width: "100%" }}
                            onChange={onFillChange2}
                        />
                    </Col>
                </Row>
                {cellRef.current != null &&
                    cellRef.current.data != null &&
                    cellRef.current.data.editable != null &&
                    cellRef.current.shape === "rect" &&
                    styleRect()}
                <Divider titlePlacement="start">{intl.get("general.font")}</Divider>
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.cell.fontSize")}</Col>
                    <Col span={10}>
                        <InputNumber
                            min={1}
                            max={100}
                            value={attrs.fontSize}
                            onChange={onFontSizeChange}
                        />
                    </Col>
                    <Col span={2}></Col>
                </Row>
                <Row align="middle" justify="center">
                    <Col span={8}>{intl.get("general.cell.fill")}</Col>
                    <Col span={12}>
                        <DebouncedColor
                            value={attrs.color}
                            style={{ width: "100%" }}
                            onChange={(val) => onColorChange(val)}
                        />
                    </Col>
                </Row>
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
                        <AttributeField
                            field={{
                                key: "width",
                                label: "W:",
                                type: AttributeType.NumberInput,
                                min: 1,
                                max: EditorGraph.appConfig.resolution.width,
                            }}
                            value={attrs.refWidth}
                            onChange={onrefWidhtChange}
                        />
                        <AttributeField
                            field={{
                                key: "height",
                                label: "H:",
                                type: AttributeType.NumberInput,
                                min: 1,
                                max: EditorGraph.appConfig.resolution.height,
                            }}
                            value={attrs.refHeight}
                            onChange={onrefHeightChange}
                        />
                        <AttributeField
                            field={{
                                key: "x",
                                label: "X:",
                                type: AttributeType.NumberInput,
                                min: 0,
                                max:
                                    EditorGraph.appConfig.resolution.width -
                                    attrs.refWidth,
                            }}
                            value={Math.round(attrs.xPosiition * 100) / 100}
                            onChange={onrefXChange}
                        />
                        <AttributeField
                            field={{
                                key: "y",
                                label: "Y:",
                                type: AttributeType.NumberInput,
                                min: 0,
                                max:
                                    EditorGraph.appConfig.resolution.height -
                                    attrs.refHeight,
                            }}
                            value={Math.round(attrs.yPosiition * 100) / 100}
                            onChange={onrefYChange}
                        />
                        <AttributeField
                            field={{
                                key: "rotation",
                                label: translate("editor.node.rotation"),
                                type: AttributeType.NumberInput,
                                precision: 1,
                            }}
                            value={attrs.rotate || 0}
                            onChange={changeRotate}
                        />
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
                        {cellRef.current != null &&
                            cellRef.current.data != null &&
                            cellRef.current.data.editable != null &&
                            styleAttr()}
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
