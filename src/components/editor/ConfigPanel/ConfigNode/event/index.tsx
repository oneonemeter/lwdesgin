import React, { useEffect, useState, useRef, memo, Fragment } from "react";
import { Row, Col } from "/@/components/common/Grid";
import { Select, Divider, Button, Input, Modal, List, Popconfirm, Popover, message } from "antd";
import { Node } from "@antv/x6";
import EditorGraph from "../../../graph";
import { translate } from "/@/utils/translate";
import { useLocale } from "/@/locale/useLocale";
import { clone, cloneDeep } from "lodash";
import {
    ExpandAltOutlined,
    DeleteOutlined,
    CaretRightOutlined,
} from "@ant-design/icons";
import styles from "./codeEdit.module.less";
import Editor, { loader } from "@monaco-editor/react";
import { runJsOnce, triggerFn } from "./eventMethod";
import { Iexample, jsExample } from "./jsExample";
import { prefix } from "/@/utils/config";
interface IProps {
    id: string;
}
type eventType = "click" | "dblclick";
type eventBehavior = "openUrl" | "runJs";
interface eventOption {
    type: eventType;
    behavior: eventBehavior;
    url?: string;
    editVisble: boolean;
    scriptText?: string;
}
interface EventAttr {
    eventOptions: eventOption[];
}

const defaultEventAttr: EventAttr = {
    eventOptions: [],
};

const { TextArea } = Input;
const { Option } = Select;
const EventNode = memo((props: IProps) => {
    useLocale();
    const { id } = props;
    const [eventAttr, setEventAttr] = useState<EventAttr>(defaultEventAttr);
    const [chooseIng, setChooseIng] = useState<boolean>(false);
    const [examples, setExamples] = useState<Iexample[]>(jsExample);
    const [popVisible, setPopVisible] = useState(false);
    const nodeRef = useRef<Node | undefined>(undefined);
    useEffect(() => {
        const node = EditorGraph.graph?.getCellById(id);
        if (node?.isNode()) {
            nodeRef.current = node;
            const data: LooseObject = nodeRef.current?.getData();
            if (data?.values?.eventAttr) {
                const newData = cloneDeep(data.values.eventAttr)
                if (!newData.eventOptions) {
                    newData.eventOptions = [];
                }
                setEventAttr(newData);
            } else {
                setEventAttr(defaultEventAttr);
            }
        }
    }, [id]);
    useEffect(() => {
        try {
            loader.config({ paths: { vs: `${prefix}/static/vs` } });
        } catch (e) {
            console.warn("monaco loader config failed", e);
        }
    }, []);
    useEffect(() => {
        if (!nodeRef.current) return;
        nodeRef.current.setData(
            {
                values: {
                    eventAttr,
                },
            },
            { silent: true }
        );
    }, [eventAttr]);
    const handleAdd = () => {
        const copyEventAttr = clone(eventAttr);
        if (!copyEventAttr.eventOptions) {
            copyEventAttr.eventOptions = [];
        }
        if(copyEventAttr.eventOptions?.length<2){
            copyEventAttr.eventOptions.push({
                type: "click",
                behavior: "openUrl",
                url: "",
                editVisble: false,
                scriptText: "",
            });
        }else{
            return message.warning(translate("event.maxCount"))
        }
        setEventAttr(copyEventAttr);
    };
    const changeType = (value: eventType, index: number) => {
        const copyEventAttr = clone(eventAttr);
        copyEventAttr.eventOptions[index].type = value;
        setEventAttr(copyEventAttr);
    };
    const changeBehavior = (value: eventBehavior, index: number) => {
        const copyEventAttr = clone(eventAttr);
        copyEventAttr.eventOptions[index].behavior = value;
        setEventAttr(copyEventAttr);
    };

    const changeUrl = (val: string, index: number) => {
        const copyEventAttr = clone(eventAttr);
        copyEventAttr.eventOptions[index].url = val;
        setEventAttr(copyEventAttr);
    };
    const changeScriptText = (val: string, index: number) => {
        const copyEventAttr = clone(eventAttr);
        copyEventAttr.eventOptions[index].scriptText = val;
        setEventAttr(copyEventAttr);
    };
    const deleteEvent = (index: number) => {
        const copyEventAttr = clone(eventAttr);
        copyEventAttr.eventOptions.splice(index, 1);
        setEventAttr(copyEventAttr);
    };

    const openEdit = (index) => {
        const copyEventAttr = clone(eventAttr);
        copyEventAttr.eventOptions[index].editVisble = true;
        setEventAttr(copyEventAttr);
    };
    const closeEdit = (index) => {
        const copyEventAttr = clone(eventAttr);
        copyEventAttr.eventOptions[index].editVisble = false;
        setEventAttr(copyEventAttr);
    };
    const applyExample = (item, index) => {
        changeScriptText(item.value(item.link, item.writeLink), index);
        setChooseIng(false);
    };
    const scriptList = (eventAttr.eventOptions || []).map((scriptOption, index) => {
        const { type, behavior, url, scriptText } = scriptOption;
        const modalTitle = (
            <>
                <span>
                    {translate("event")}
                    {index + 1}: {translate("event.javascript")}
                    <Button
                        size="small"
                        icon={<CaretRightOutlined />}
                        style={{ margin: 5 }}
                        onClick={() => runJsOnce(nodeRef.current!, scriptText)}
                    />
                </span>

                <Button
                    style={{ marginBottom: 5 }}
                    size="small"
                    onClick={() => setChooseIng(!chooseIng)}
                >
                    {chooseIng
                        ? translate("event.example.packUp")
                        : translate("event.example.useExample")}
                </Button>

                {chooseIng && (
                    <List
                        size="small"
                        header={<div>{translate("event.example")}</div>}
                        bordered
                        dataSource={examples || []}
                        renderItem={(item) => {
                            return (
                                <List.Item
                                    actions={[
                                        <a
                                            onClick={() =>
                                                applyExample(item, index)
                                            }
                                        >
                                            {translate("event.example.use")}
                                        </a>,
                                    ]}
                                >
                                    {item.name}
                                </List.Item>
                            );
                        }}
                    />
                )}
            </>
        );
        return (
            <Fragment key={index}>
                <Row align="middle" justify="center">
                    <Col span={20}>
                        <Divider
                            titlePlacement="start"
                            style={{ marginTop: "15px" }}
                        >
                            {translate("event")}
                            {index + 1}
                        </Divider>
                    </Col>
                    <Col span={4}>
                        <Popconfirm
                            title={translate("attr.arr.confirm")}
                            placement="left"
                            onConfirm={() => deleteEvent(index)}
                            okText={translate("system.confirm")}
                            cancelText={translate("system.cancel")}
                        >
                            <Button
                                danger
                                ghost
                                size="small"
                                icon={<DeleteOutlined />}
                            />
                        </Popconfirm>
                    </Col>
                </Row>
                <Row align="middle" justify="center">
                    <Col span={8}>{translate("event.type")}</Col>
                    <Col span={12} style={{ display: "flex" }}>
                        <Select
                            style={{ width: "145px" }}
                            value={type}
                            onChange={(value) => {
                                changeType(value, index);
                            }}
                        >
                            <Option value="click">
                                {translate("event.click")}
                            </Option>
                            <Option value="dblclick">
                                {translate("event.dblclick")}
                            </Option>
                        </Select>
                    </Col>
                </Row>
                <Row align="middle" justify="center">
                    <Col span={8}>{translate("event.behavior")}</Col>
                    <Col
                        span={12}
                        style={{ display: "flex", marginTop: "5px" }}
                    >
                        <Select
                            style={{ width: "145px" }}
                            value={behavior}
                            onChange={(value) => {
                                changeBehavior(value, index);
                            }}
                        >
                            <Option value="openUrl">
                                {translate("event.openUrl")}
                            </Option>
                            <Option value="runJs">
                                {translate("event.runJs")}
                            </Option>
                        </Select>
                    </Col>
                </Row>
                {behavior == "openUrl" && (
                    <Row align="middle" justify="center">
                        <Col span={8}>{translate("event.url")}</Col>
                        <Col
                            span={12}
                            style={{ display: "flex", marginTop: "5px" }}
                        >
                            <Input
                                style={{ width: "145px" }}
                                placeholder="url"
                                value={url || ""}
                                onChange={(e) =>
                                    changeUrl(e.target.value.trim(), index)
                                }
                            />
                        </Col>
                    </Row>
                )}
                {behavior == "runJs" && (
                    <Row align="middle" justify="center">
                        <Col span={8}>{translate("event.javaScriptText")}</Col>
                        <Col
                            span={12}
                            style={{ display: "flex", marginTop: "5px" }}
                        >
                            <TextArea
                                placeholder={translate(
                                    "event.textarea.placeholder"
                                )}
                                allowClear
                                value={scriptText || ""}
                                onChange={(e) =>
                                    changeScriptText(e.target.value, index)
                                }
                            />
                            <Button
                                size="small"
                                icon={<ExpandAltOutlined />}
                                onClick={() => openEdit(index)}
                            />
                            <Modal
                                width="60vw"
                                mask={{ closable: false }}
                                className={styles.modal}
                                closable
                                title={modalTitle}
                                open={
                                    eventAttr.eventOptions[index].editVisble
                                }
                                footer={false}
                                onCancel={() => closeEdit(index)}
                                onOk={() => closeEdit(index)}
                            >
                                <Editor
                                    className={styles.codeEdit}
                                    height="70vh"
                                    language="javascript"
                                    theme="light"
                                    value={scriptText || ""}
                                    onChange={(value) =>
                                        changeScriptText(value || "", index)
                                    }
                                />
                            </Modal>
                        </Col>
                    </Row>
                )}
            </Fragment>
        );
    });
    return (
        <div
            style={{
                width: "100%",
                boxSizing: "border-box",
            }}
        >
            <Row align="middle" justify="center">
                <Button
                    type="primary"
                    size="large"
                    style={{ width: "200px" }}
                    onClick={handleAdd}
                >
                    {translate("event.addEvent")}
                </Button>
            </Row>
            {scriptList}
            <div style={{ height: "5px" }}></div>
        </div>
    );
});

export { EventNode };
export type { eventType, EventAttr };
