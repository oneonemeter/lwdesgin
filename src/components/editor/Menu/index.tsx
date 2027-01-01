import { Menu } from "antd";
import "@antv/x6-react-components/es/menu/style/index.css";
import { memo, useEffect, useState } from "react";
import { Node, Cell } from "@antv/x6";
import { Command } from "/@/common/constants";
import {
    UndoOutlined,
    RedoOutlined,
    ScissorOutlined,
    CopyOutlined,
    SnippetsOutlined,
    DeleteOutlined,
    ClearOutlined,
    VerticalAlignTopOutlined,
    VerticalAlignBottomOutlined,
    GroupOutlined,
    UngroupOutlined,
    LockOutlined,
    UnlockOutlined,
    PictureOutlined,
} from "@ant-design/icons";
import intl from "react-intl-universal";
import EditorGraph from "../graph";
import { SelectType } from "/@/common/constants";
import { groupComponent } from "./groupComponent";
import { ReactShape } from "@antv/x6-react-shape";
import { aligns } from "../graph/operate";
import style from "./index.module.less";
import { useLocale } from "/@/locale/useLocale";

const Divider = Menu.Divider;
const SubMenu = Menu.SubMenu;
interface IProps {
    type: SelectType;
    canUndo: boolean;
    canRedo: boolean;
    canPaste: boolean;
    canDismiss: boolean;
    canGroup: boolean;
    currentNode: Node | null;
    selectedNodes: Cell[] | null;
    handleClick: (name: string) => void;
}

const canParing = [
    "shape-thermostat",
    "shape-d5Thermostat",
    "shape-cqthermostat",
];
const checkCanParing = (node: Node | null): boolean => {
    const reactShape = node as ReactShape;
    if (node) {
        //before
        //return canParing.includes(reactShape?.component as string);
        return canParing.includes(reactShape?.shape as string);
    } else return false;
};

const MenuEx = memo((props: IProps) => {
    useLocale();
    const selectType = props.type;
    const { canDismiss, canGroup, currentNode, selectedNodes } = props;
    const [moveable, setMoveable] = useState(false);
    useEffect(() => {
        setMoveable(
            currentNode?.data?.moveable == true ||
                currentNode?.data?.moveable == null
                ? true
                : false
        );
    }, [currentNode?.data?.moveable]);

    const handleMenu = (name: string) => {
        switch (name) {
            case Command.group: {
                const graph = EditorGraph.graph;
                groupComponent(graph, graph.getSelectedCells());
                break;
            }
        }
        props.handleClick(name);
        EditorGraph.hidenMenu();
    };
    return (
        <div className={style.menu}>
            <Menu
                selectable={false}
                defaultSelectedKeys={[]}
                onClick={(e) => {
                    handleMenu(e.key);
                }}
                items={[
                    {
                        key: Command.Undo,
                        label: intl.get("general.tool.undo"),
                        disabled: !props.canUndo,
                        icon: <UndoOutlined />,
                    },
                    {
                        key: Command.Redo,
                        label: intl.get("general.tool.redo"),
                        disabled: !props.canRedo,
                        icon: <RedoOutlined />,
                    },
                    { type: "divider" },
                    {
                        key: Command.Copy,
                        label: intl.get("general.tool.copy"),
                        disabled: selectType == SelectType.Page,
                        icon: <CopyOutlined />,
                    },
                    {
                        key: Command.Cut,
                        label: intl.get("general.tool.cut"),
                        disabled: selectType == SelectType.Page,
                        icon: <ScissorOutlined />,
                    },
                    {
                        key: Command.Paste,
                        label: intl.get("general.tool.paste"),
                        disabled: !props.canPaste,
                        icon: <SnippetsOutlined />,
                    },
                    {
                        key: Command.CopyImage,
                        label: intl.get("general.tool.copyImage"),
                        icon: <PictureOutlined />,
                    },
                    {
                        type: "divider",
                    },
                    {
                        key: Command.Remove,
                        label: intl.get("general.tool.remove"),
                        disabled: selectType == SelectType.Page,
                        icon: <DeleteOutlined />,
                    },
                    {
                        key: Command.Clear,
                        label: intl.get("general.tool.clear"),
                        icon: <ClearOutlined />,
                    },
                    {
                        type: "divider",
                    },
                    {
                        key: Command.ToLast,
                        label: intl.get("general.tool.toLast"),
                        icon: <VerticalAlignBottomOutlined />,
                        style: {
                            display:
                                selectType == SelectType.Node ? "" : "none",
                        },
                    },
                    {
                        key: Command.ToNext,
                        label: intl.get("general.tool.toNext"),
                        icon: <VerticalAlignTopOutlined />,
                        style: {
                            display:
                                selectType == SelectType.Node ? "" : "none",
                        },
                    },
                    {
                        key: Command.ToBack,
                        label: intl.get("general.tool.toBack"),
                        icon: <VerticalAlignBottomOutlined />,
                        style: {
                            display:
                                selectType == SelectType.Node ? "" : "none",
                        },
                    },
                    {
                        key: Command.ToFront,
                        label: intl.get("general.tool.toFront"),
                        icon: <VerticalAlignTopOutlined />,
                        style: {
                            display:
                                selectType == SelectType.Node ? "" : "none",
                        },
                    },
                    {
                        type: "divider",
                        style: {
                            display:
                                selectType == SelectType.Node ? "" : "none",
                        },
                    },
                    {
                        key: Command.lock,
                        label: intl.get("general.tool.lock"),
                        icon: <UnlockOutlined />,
                        style: {
                            display:
                                selectType == SelectType.Node && moveable
                                    ? ""
                                    : "none",
                        },
                        onClick: () => {
                            if (currentNode) {
                                // const newData = { ...currentNode.data };
                                // newData.moveable = false;
                                // // currentNode.setData(newData);
                                // //currentNode.data = newData;
                                // // currentNode.data.moveable=false;
                                // if (currentNode.id) {
                                //     const graph = EditorGraph.graph;
                                //     const cell = graph?.getCellById(currentNode.id);
                                //     cell.setData(newData);
                                // }
                                setMoveable(false);
                            }
                        },
                    },
                    {
                        key: Command.unlock,
                        label: intl.get("general.tool.unlock"),
                        icon: <LockOutlined />,
                        style: {
                            display:
                                selectType == SelectType.Node && !moveable
                                    ? ""
                                    : "none",
                        },
                        onClick: () => {
                            if (currentNode) {
                                // const newData = { ...currentNode.data };
                                // newData.moveable = true;
                                // //currentNode.setData(newData);
                                // //currentNode.data = newData;
                                // //currentNode.data.moveable=true;
                                // if (currentNode.id) {
                                //     const graph = EditorGraph.graph;
                                //     const cell = graph?.getCellById(currentNode.id);
                                //     cell.setData(newData);
                                // }
                                setMoveable(true);
                            }
                        },
                    },
                    {
                        type: "divider",
                        style: {
                            display: canGroup || canDismiss ? "" : "none",
                        },
                    },
                    {
                        key: Command.group,
                        label: intl.get("group"),
                        icon: <GroupOutlined />,
                        style: { display: canGroup ? "" : "none" },
                    },
                    {
                        key: Command.dismissGroup,
                        label: intl.get("dismiss"),
                        icon: <UngroupOutlined />,
                        style: { display: canDismiss ? "" : "none" },
                    },
                ]}
            />
        </div>
    );
});
export { MenuEx };
