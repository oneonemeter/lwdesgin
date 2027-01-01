import type { JSX } from "react";
import { Toolbar } from "@antv/x6-react-components";
import { Command } from "/@/common/constants";
import {
    ClearOutlined,
    SaveOutlined,
    PrinterOutlined,
    UndoOutlined,
    RedoOutlined,
    CopyOutlined,
    ScissorOutlined,
    SnippetsOutlined,
    DeleteOutlined,
    DownOutlined,
    EyeOutlined,
    NodeIndexOutlined,
} from "@ant-design/icons";
import { Select, Button, Dropdown, Menu, Space } from "antd";
import "@antv/x6-react-components/es/toolbar/style/index.css";
import intl from "react-intl-universal";
import { useEffect, useRef, useState, memo } from "react";
import {
    arrowTypeStart,
    arrowTypeEnd,
} from "../ConfigPanel/ConfigEdge/arrowtype";
import { Shape } from "@antv/x6";
import { Debounced } from "../../../utils/debounced";
import styles from "../ConfigPanel/ConfigEdge/configedge.module.less";
import style from "./index.module.less";

import { aligns, Operate } from "../graph/operate";
import EditorGraph from "../graph";
import { DebouncedColor } from "../../common/inputColor";
import { edgeDefaultOptions } from "/@/options/edgeOptions";
import type { MenuProps } from 'antd';
import { useLocale } from "/@/locale/useLocale";

const Item = Toolbar.Item;
const Group = Toolbar.Group;
const { Option } = Select;

interface IProps {
    canUndo: boolean;
    canRedo: boolean;
    canPaste: boolean;
    handleClick: (name: string) => void;
}

const ToolBarEx = memo((props: IProps) => {
    useLocale();
    const [edgeType, setEdgeType] = useState("normal");
    const [startArrowType, setStartArrowType] = useState("straight");
    const [endArrowType, setEndArrowType] = useState("classic");
    const [edgeColor, setEdgeColor] = useState(edgeDefaultOptions.stroke);
    const [edgeRouter, setEdgeRouter] = useState("manhattan");
    const [onOff, setOnOff] = useState(false); //开关
    const customSessionRef = useRef<{ stop: () => void } | null>(null);
    const [canAlign, setCanAlign] = useState(false);
    const [canEdit, setCanEdit] = useState(false); //增删
    useEffect(() => {
        Shape.Edge.config({
            attrs: {
                line: {
                    stroke: edgeColor,
                    strokeWidth: edgeDefaultOptions.strokeWidth,
                    sourceMarker:
                        startArrowType === "straight" ? "" : startArrowType,
                    targetMarker: {
                        name: endArrowType === "straight" ? "" : endArrowType,
                    },
                },
            },
            connector: {
                name: edgeType,
            },
            router: { name: edgeRouter },
        });
    }, [edgeColor, edgeRouter, edgeType, endArrowType, startArrowType]);
    useEffect(() => {
        // 工具栏卸载时退出可能仍处于激活状态的自定义图形绘制
        return () => {
            customSessionRef.current?.stop();
            customSessionRef.current = null;
        };
    }, []);
    useEffect(() => {
        const checkedAlign = () => {
            const selectNodeNum = () => {
                return EditorGraph.graph.getSelectedCellCount();
            };
            if (selectNodeNum() > 1) {
                setCanAlign(true);
            } else {
                setCanAlign(false);
            }
            if (selectNodeNum() > 0) {
                setCanEdit(true);
            } else {
                setCanEdit(false);
            }
        };

        EditorGraph.graph.on("node:unselected", checkedAlign);
        EditorGraph.graph.on("node:selected", checkedAlign);
        return () => {
            EditorGraph.graph.off("node:unselected", checkedAlign);
            EditorGraph.graph.off("node:selected", checkedAlign);
        };
    }, []);

    const alignMenus: JSX.Element[] = [];
    aligns.forEach((value, index) => {
        const Icon = value[2] as React.ComponentType;
        alignMenus.push(
            <Item
                disabled={!canAlign}
                key={value[0] as string}
                name={value[0] as string}
                tooltip={intl.get(value[1] as string)}
                icon={<Icon />}
            />
        );
    });

    const noneArrow = (
        <div className={style.straight}>
            <svg
                _ngcontent-xmn-c51=""
                xmlns="http://www.w3.org/2000/svg"
                version="1.1"
            >
                <g
                    _ngcontent-xmn-c51=""
                    fill="none"
                    stroke="black"
                    strokeWidth="1"
                >
                    <path _ngcontent-xmn-c51="" d="M0 9 l50 0"></path>
                </g>
            </svg>
        </div>
    );

    // const arrowStarChild = (
    //     <Menu
    //         onClick={(val) => {
    //             changeStartArrow(val.key);
    //             setStartArrowType(val.key);
    //         }}
    //         selectedKeys={[startArrowType]}
    //     >
    //         <Menu.Item key={"straight"}>{noneArrow}</Menu.Item>
    //         {arrowTypeStart.map((item) => {
    //             return (
    //                 <Menu.Item key={item[0]}>
    //                     <div
    //                         className={
    //                             styles.geIcon +
    //                             " " +
    //                             styles[`geSprite-${item[1]}`]
    //                         }
    //                     ></div>
    //                 </Menu.Item>
    //             );
    //         })}
    //     </Menu>
    // );
    // arrowStarChild开始：
    const arrStartArr = arrowTypeStart.map(((item, index) => {
        return {
            key: item[0],
            label: (
                <div
                    className={
                        styles.geIcon +
                        " " +
                        styles[`geSprite-${item[1]}`]
                    }
                ></div>
            )
        }
    })
    )
    const arrowStarChild: MenuProps['items'] = [
        {
            key: "straight",
            label: noneArrow
        },
        ...arrStartArr
    ]
    const onArrowStarClick: MenuProps['onClick'] = ({ key }) => {
        changeStartArrow(key);
        setStartArrowType(key);
    };
    // arrowStarChild结束：

    const getArrowDiv = (direction: string, key: string) => {
        return key == "straight" ? (
            noneArrow
        ) : (
            <div
                className={
                    styles.geIcon + " " + styles[`geSprite-${direction}${key}`]
                }
            ></div>
        );
    };

    // const arrowEndChild = (
    //     <Menu
    //         onClick={(val) => {
    //             changeEndArrow(val.key);
    //             setEndArrowType(val.key);
    //         }}
    //         selectedKeys={[endArrowType]}
    //     >
    //         <Menu.Item key={"straight"}>{noneArrow}</Menu.Item>
    //         {arrowTypeEnd.map((item) => {
    //             return (
    //                 <Menu.Item key={item[0]}>
    //                     <div
    //                         className={
    //                             styles.geIcon +
    //                             " " +
    //                             styles[`geSprite-${item[1]}`]
    //                         }
    //                     ></div>
    //                 </Menu.Item>
    //             );
    //         })}
    //     </Menu>
    // );
    // arrowEndChild开始
    const onArrowEndClick: MenuProps['onClick'] = ({ key }) => {
        changeEndArrow(key);
        setEndArrowType(key);
    };
    const arrEndArr = arrowTypeEnd.map((item) => {
        return {
            key: item[0],
            label: (
                <div
                    className={
                        styles.geIcon +
                        " " +
                        styles[`geSprite-${item[1]}`]
                    }
                ></div>
            )
        }
    })
    const arrowEndChild: MenuProps['items'] = [
        {
            key: "straight",
            label: noneArrow
        },
        ...arrEndArr
    ]
    // arrowEndChild结束

    const changeEdgeType = (val) => {
        Shape.Edge.config({
            connector: {
                name: val,
            },
        });
    };

    const changeStartArrow = (val) => {
        Shape.Edge.config({
            attrs: {
                line: {
                    stroke: edgeColor,
                    strokeWidth: edgeDefaultOptions.strokeWidth,
                    sourceMarker: val === "straight" ? "" : val,
                    targetMarker: {
                        name: endArrowType === "straight" ? "" : endArrowType,
                    },
                },
            },
        });
    };

    const changeEndArrow = (val) => {
        Shape.Edge.config({
            attrs: {
                line: {
                    stroke: edgeColor,
                    strokeWidth: edgeDefaultOptions.strokeWidth,
                    sourceMarker:
                        startArrowType === "straight" ? "" : startArrowType,
                    targetMarker: {
                        name: val === "straight" ? "" : val,
                    },
                },
            },
        });
    };

    const changeEdgeColor = (val) => {
        Shape.Edge.config({
            attrs: {
                line: {
                    stroke: val,
                    strokeWidth: edgeDefaultOptions.strokeWidth,
                    sourceMarker:
                        startArrowType === "straight" ? "" : startArrowType,
                    targetMarker: {
                        name: endArrowType === "straight" ? "" : endArrowType,
                    },
                },
            },
        });
    };
    const changeEdgeRouter1 = (val) => {
        Shape.Edge.config({
            router: {
                name: val,
            },
            tools: {
                name: "",
            },
        });
    };
    // const changeEdgeRouter2 = (val) => {
    //     Shape.Edge.config({
    //         router: {
    //             name: val,
    //         },
    //         tools: {
    //             name: "vertices",
    //             args: {
    //                 attrs: {
    //                     fill: "#666",
    //                     r: 1,
    //                 },
    //                 snapRadius: 1, //移动路径点过程中的吸附半径。
    //                 addable: false, //在边上按下鼠标时，是否可以添加新的路径点。
    //                 removeRedundancies: false, //是否自动移除冗余的路径点。
    //                 removable: false, //是否可以通过双击移除路径点。
    //                 stopPropagation: true, //是否阻止工具上的鼠标事件冒泡到边视图上
    //             },
    //         },
    //     });
    // };

    // const edgeRouterMenu = (
    //     <Menu
    //         onClick={(val) => {
    //             changeEdgeRouter1(val.key);
    //             setEdgeRouter(val.key);
    //         }}
    //         selectedKeys={[edgeRouter]}
    //     >
    //         <Menu.Item
    //             key={"normal"}
    //             title={intl.get("general.tool.router.normal.desc")}
    //         >
    //             {intl.get("general.tool.router.normal")}
    //         </Menu.Item>
    //         <Menu.Item
    //             key={"orth"}
    //             title={intl.get("general.tool.router.orth.desc")}
    //         >
    //             {intl.get("general.tool.router.orth")}
    //         </Menu.Item>
    //         <Menu.Item
    //             key={"oneSide"}
    //             title={intl.get("general.tool.router.oneSide.desc")}
    //         >
    //             {intl.get("general.tool.router.oneSide")}
    //         </Menu.Item>
    //         <Menu.Item
    //             key={"manhattan"}
    //             title={intl.get("general.tool.router.manhattan.desc")}
    //         >
    //             {intl.get("general.tool.router.manhattan")}
    //         </Menu.Item>
    //         <Menu.Item
    //             key={"metro"}
    //             title={intl.get("general.tool.router.metro.desc")}
    //         >
    //             {intl.get("general.tool.router.metro")}
    //         </Menu.Item>
    //     </Menu>
    // );
    const onEdgeRouterClick: MenuProps['onClick'] = ({ key }) => {
        changeEdgeRouter1(key);
        setEdgeRouter(key);
    };
    const edgeRouterMenu: MenuProps['items'] = [
        {
            key: "normal",
            label: intl.get("general.tool.router.normal"),
            title: intl.get("general.tool.router.normal.desc")
        },
        {
            key: "orth",
            label: intl.get("general.tool.router.orth"),
            title: intl.get("general.tool.router.orth.desc")
        },
        {
            key: "oneSide",
            label: intl.get("general.tool.router.oneSide"),
            title: intl.get("general.tool.router.oneSide.desc")
        },
        {
            key: "manhattan",
            label: intl.get("general.tool.router.manhattan"),
            title: intl.get("general.tool.router.manhattan.desc")
        },
        {
            key: "metro",
            label: intl.get("general.tool.router.metro"),
            title: intl.get("general.tool.router.metro.desc")
        },
    ]
    // const menuEdge = (
    //     <Menu
    //         onClick={(info) => {
    //             changeEdgeType(info.key);
    //             setEdgeType(info.key);
    //         }}
    //         selectedKeys={[edgeType]}
    //     >
    //         <Menu.Item
    //             key={"normal"}
    //             title={intl.get("general.tool.connector.normal.desc")}
    //         >
    //             {intl.get("general.tool.connector.normal")}
    //         </Menu.Item>
    //         <Menu.Item
    //             key={"smooth"}
    //             title={intl.get("general.tool.connector.smooth.desc")}
    //         >
    //             {intl.get("general.tool.connector.smooth")}
    //         </Menu.Item>
    //         <Menu.Item
    //             key={"rounded"}
    //             title={intl.get("general.tool.connector.rounded.desc")}
    //         >
    //             {intl.get("general.tool.connector.rounded")}
    //         </Menu.Item>
    //         <Menu.Item
    //             key={"jumpover"}
    //             title={intl.get("general.tool.connector.jumpover.desc")}
    //         >
    //             {intl.get("general.tool.connector.jumpover")}
    //         </Menu.Item>
    //     </Menu>
    // );
    const onMenuEdgeClick: MenuProps['onClick'] = ({ key }) => {
        changeEdgeType(key);
        setEdgeType(key);
    };
    const menuEdge: MenuProps['items'] = [
        {
            key: "normal",
            label: intl.get("general.tool.connector.normal"),
            title: intl.get("general.tool.connector.normal.desc")
        },
        {
            key: "smooth",
            label: intl.get("general.tool.connector.smooth"),
            title: intl.get("general.tool.connector.smooth.desc")
        },
        {
            key: "rounded",
            label: intl.get("general.tool.connector.rounded"),
            title: intl.get("general.tool.connector.rounded.desc")
        },
        {
            key: "jumpover",
            label: intl.get("general.tool.connector.jumpover"),
            title: intl.get("general.tool.connector.jumpover.desc")
        },

    ]
    return (
        <div>
            <Toolbar
                hoverEffect={true}
                size="small"
                onClick={props.handleClick}
            >
                <Group>
                    <Item
                        name={Command.Remove}
                        icon={<DeleteOutlined />}
                        tooltip={intl.get("general.tool.remove")}
                        disabled={!canEdit}
                    />
                    <Item
                        name={Command.Clear}
                        icon={<ClearOutlined />}
                        tooltip={intl.get("general.tool.clear")}
                    />
                    <Item
                        onClick={() => {
                            if (onOff) {
                                // 再次点击退出绘制模式，回调里会重置 onOff
                                customSessionRef.current?.stop();
                                return;
                            }
                            setOnOff(true);
                            customSessionRef.current = Operate.Custom(
                                edgeColor,
                                () => {
                                    customSessionRef.current = null;
                                    setOnOff(false);
                                },
                                1
                            );
                        }}
                        active={onOff}
                        icon={<NodeIndexOutlined />}
                        tooltip={intl.get("general.tool.custom.graph")}
                    ></Item>
                </Group>
                <Group>
                    <Item
                        name={Command.Undo}
                        tooltip={intl.get("general.tool.undo")}
                        icon={<UndoOutlined />}
                        disabled={!props.canUndo}
                    />
                    <Item
                        name={Command.Redo}
                        tooltip={intl.get("general.tool.redo")}
                        icon={<RedoOutlined />}
                        disabled={!props.canRedo}
                    />
                </Group>
                <Group>
                    <Item
                        name={Command.Copy}
                        tooltip={intl.get("general.tool.copy")}
                        icon={<CopyOutlined />}
                        disabled={!canEdit}
                    />
                    <Item
                        name={Command.Cut}
                        tooltip={intl.get("general.tool.cut")}
                        icon={<ScissorOutlined />}
                        disabled={!canEdit}
                    />
                    <Item
                        name={Command.Paste}
                        tooltip={intl.get("general.tool.paste")}
                        icon={<SnippetsOutlined />}
                        disabled={!props.canPaste}
                    />
                </Group>
                <Group>{alignMenus}</Group>
                <Group>
                    <Item>
                        {/* <Dropdown overlay={arrowStarChild}> */}
                        <Dropdown menu={{
                            items: arrowStarChild,
                            onClick: onArrowStarClick,
                            selectable: true,
                            defaultSelectedKeys: [startArrowType],
                        }}>
                            <Space>
                                {getArrowDiv("start", startArrowType)}
                                <DownOutlined />
                            </Space>
                        </Dropdown>
                    </Item>

                    <Item>
                        {/* <Dropdown overlay={arrowEndChild}> */}
                        <Dropdown menu={{
                            items: arrowEndChild,
                            onClick: onArrowEndClick,
                            selectable: true,
                            defaultSelectedKeys: [endArrowType],
                        }}>
                            <Space>
                                {getArrowDiv("end", endArrowType)}
                                <DownOutlined />
                            </Space>
                        </Dropdown>
                    </Item>
                    <Item>
                        {/* <Dropdown overlay={menuEdge}> */}
                        <Dropdown menu={{
                            items: menuEdge,
                            onClick: onMenuEdgeClick,
                            selectable: true,
                            defaultSelectedKeys: [edgeType]
                        }}>
                            <Space>
                                {intl.get(`general.tool.connector.${edgeType}`)}
                                <DownOutlined />
                            </Space>
                        </Dropdown>
                    </Item>
                    <Item>
                        {/* <Dropdown overlay={edgeRouterMenu}> */}
                        <Dropdown menu={{
                            items: edgeRouterMenu,
                            onClick: onEdgeRouterClick,
                            selectable: true,
                            defaultSelectedKeys: [edgeRouter]
                        }}>
                            <Space>
                                {intl.get(`general.tool.router.${edgeRouter}`)}
                                <DownOutlined />
                            </Space>
                        </Dropdown>
                    </Item>
                    <Item>
                        <DebouncedColor
                            value={edgeColor}
                            onChange={(val) => {
                                changeEdgeColor(val);
                                setEdgeColor(val);
                            }}
                        />
                    </Item>
                </Group>
                <Group>
                    <Item
                        name={Command.Preview}
                        icon={<EyeOutlined />}
                        tooltip={intl.get("general.tool.preview")}
                    />
                </Group>
            </Toolbar>
        </div>
    );
});
export { ToolBarEx };
