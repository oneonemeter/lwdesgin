/* eslint-disable react-refresh/only-export-components */
import {
    CSSProperties,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import styles from "./index.module.less";
import {
    EyeInvisibleOutlined,
    EyeOutlined,
    UnlockOutlined,
    LockOutlined,
    CaretRightOutlined,
    DeleteOutlined,
    VerticalAlignTopOutlined,
    VerticalAlignBottomOutlined
} from "@ant-design/icons";
import { Button, message, Tooltip } from "antd";
import classNames from "classnames";
import { Node } from "@antv/x6";
import { removeSelectedTool, selectedTool } from "./tools";
import EditorGraph from "../../graph";
import { wrapGroupComponentChild } from "/@/utils";
import { translate } from "/@/utils/translate";


export const setNodeVisible=(nodeId: string, visible: boolean)=>{
    const graphEle = EditorGraph.graph.options.container as HTMLElement;
    const nodeEle = graphEle?.querySelector(`.x6-cell[data-cell-id="${nodeId}"]`) as HTMLElement;
    if (!nodeEle){
        return;
    } 
    nodeEle.style.display = visible ? "block" : "none";
}

export const NodeListItem = (props: IProps) => {
    const { node, className, active, style, handleClick } = props;
    const [hovering, setHovering] = useState(false);
    const [expand, setExpand] = useState(false);
    const [editing, setEditing] = useState(false);
    const [nodeName, setNodeName] = useState(node.data?.cellName);
    //节点隐藏
    const [visible, setVisible] = useState(node.data?.visible);
    //节点z-index
    //const [zIndex,setZindex] = useState(node.getZIndex())
    const [moveable, setMoveable] = useState(node.data?.moveable);
    const inputRef = useRef<HTMLInputElement>(null);
    const childs = node.getChildren();
    const updateDataNodeName = useCallback(() => {
        const nodes = EditorGraph.graph.getNodes();
        const sameName = nodes.find((n) => {
            const data = n.getData();
            return n.id !== node.id && data?.cellName === nodeName;
        });
        if (sameName) {
            message.error(translate("editor.nodeList.duplicateName"));
            setNodeName(node.data?.cellName);
        } else {
            node.setData({
                ...node.data,
                cellName: nodeName,
            });
        }
        setEditing(false);
        inputRef.current?.blur();
    }, [node, nodeName]);
    useEffect(() => {
        const changeVisible = ({ current }) => {
            setVisible(current);
        };
        const changeData = ({ current: data }) => {
            setVisible(data.visible);
            setMoveable(data.moveable);
            setNodeName(data.cellName);
        };
        // const changeZIndex = ({ current }) => {
        //     setZindex(current);
        // };
        node.on("change:visible", changeVisible);
        node.on("change:data", changeData);
        //node.on("change:zIndex", changeZIndex);
        
        return () => {
            node.off("change:visible", changeVisible);
            node.off("change:data", changeData);
          //  node.off("change:zIndex", changeZIndex);
        };
    }, [node]);
    useEffect(() => {
        const input = inputRef.current;
        if (!input) return undefined;
        const enterKeyListener = (event) => {
            if (editing && event.keyCode === 13) {
                event.preventDefault();
                updateDataNodeName();
            }
        };
        input.addEventListener("keyup", enterKeyListener);
        return () => {
            input.removeEventListener("keyup", enterKeyListener);
        };
    }, [editing, updateDataNodeName]);
    useEffect(() => {
        const listener = (e) => {
            if (!editing) return;
            if (
                !inputRef.current ||
                (inputRef.current as HTMLElement).contains(
                    e.target as HTMLElement
                )
            ) {
                return;
            }
            updateDataNodeName();
        };
        document.addEventListener("click", listener);
        return () => {
            document.removeEventListener("click", listener);
        };
    }, [editing, updateDataNodeName]);
    useEffect(() => {
        if (active) {
            selectedTool(node);
        } else {
            removeSelectedTool(node);
        }
        return () => {
            removeSelectedTool(node);
        };
    }, [active, node]);

    const classes = classNames(className, {
        [styles.nodeListItem]: true,
        [styles.itemActive]: active || editing,
    });
    const toogleVisible = useCallback(
        (e) => {
            e.stopPropagation();
            const newData = { ...node.data };
            const newVisible = newData.visible == null ? false : !visible;
            newData.visible = newVisible;
            node.setData(newData);
            setNodeVisible(node.id,newVisible)
            const childs = node.getChildren();
            if (childs) {
                childs.forEach((child) => {
                    const childData = { ...child.data };
                    if (child.isNode()) {
                        childData.visible = newVisible;
                        child.setData(childData);
                        setNodeVisible(child.id,newVisible)
                    }
                });
            }
        },
        [visible, node]
    );
    
    const toogleMoveable = useCallback(
        (e) => {
            e.stopPropagation();
            const newData = { ...node.data };
            const childs = node.getChildren();
            const newMoveable = newData.moveable == null ? false : !moveable;
            newData.moveable = newMoveable;
            node.setData(newData);
            if (childs) {
                childs.forEach((child) => {
                    const childData = { ...child.data };
                    if (child.isNode()) {
                        childData.moveable = newMoveable;
                        child.setData(childData);
                    }
                });
            }
        },
        [moveable, node]
    );

    const deleteNode = useCallback(
        (e) => {
            e.stopPropagation();
            node.remove()
        },
        [node]
    );
    const toFontNode = useCallback(
        (e) => {
            e.stopPropagation();
            node.toFront()
        },
        [node]
    );
    const toBackNode = useCallback(
        (e) => {
            e.stopPropagation();
            node.toBack()
        },
        [node]
    );
    const handleEnter = useCallback(() => {
        selectedTool(node);
        setHovering(true);
    }, [node]);
    const handleLeave = useCallback(() => {
        !active && removeSelectedTool(node);
        setHovering(false);
    }, [node, active]);
    const clickItem = useCallback(() => {
        handleClick && handleClick(node);
        if (node.getChildren()) {
            setExpand(!expand);
        }
    }, [handleClick, node, expand]);

    const inputStyle = editing
        ? {}
        : {
              background: "transparent",
          };
    const editNodeName = (e) => {
        setNodeName(e.target.value);
    };
    const childsEl = useMemo(() => {
        return node.getChildren()?.map((n) => {
            if (!n.isNode()) return null;
            return (
                <NodeListItem
                    style={{ marginLeft: 10 }}
                    key={n.id}
                    node={n}
                    handleClick={(node) => handleClick && handleClick(node)}
                />
            );
        });
    }, [node, handleClick]);

    return (
        <>
            <li
                className={classes}
                onClick={clickItem}
                onMouseEnter={handleEnter}
                onMouseLeave={handleLeave}
            >
                    <div className={styles.nodeListItemWrap} style={style}>
                        <div className={styles.itemIcon}>
                            {childs && childs.length > 0 && (
                                <CaretRightOutlined
                                    style={{ fontSize: 12 }}
                                    rotate={expand ? 90 : 0}
                                />
                            )}
                        </div>
                    <Tooltip title={nodeName}>
                        <input
                            ref={inputRef}
                            readOnly={!editing}
                            className={styles.itemLabel}
                            style={inputStyle}
                            value={nodeName}
                            onChange={editNodeName}
                            onDoubleClick={() => setEditing(true)}
                        ></input>
                    </Tooltip>

                        <div className={styles.itemAction}>
                            {hovering && (
                                <>
                                <Tooltip title={translate("editor.nodeList.moveToTop")}>
                                    <Button
                                        className={styles.conciseBtn}
                                        icon={
                                            <VerticalAlignTopOutlined />
                                        }
                                        size="small"
                                        onClick={toFontNode}
                                    ></Button>
                                </Tooltip>
                                <Tooltip title={translate("editor.nodeList.moveToBottom")}>
                                    <Button
                                        className={styles.conciseBtn}
                                        icon={
                                            <VerticalAlignBottomOutlined />
                                        }
                                        size="small"
                                        onClick={toBackNode}
                                    ></Button>
                                </Tooltip>
                                <Tooltip title={visible === true ||
                                            visible == null   ?translate("common.hide") :translate("common.show")}>
                                    <Button
                                        className={styles.conciseBtn}
                                        icon={
                                            visible ? (
                                                <EyeOutlined />
                                            ) : (
                                                <EyeInvisibleOutlined />
                                            )
                                        }
                                        size="small"
                                        onClick={toogleVisible}
                                    ></Button>
                                </Tooltip>
                                <Tooltip title={moveable === true ||
                                            moveable == null  ?translate("general.tool.lock") :translate("general.tool.unlock")}>
                                    <Button
                                        className={styles.conciseBtn}
                                        icon={
                                            moveable === true ||
                                            moveable == null ? (
                                                <UnlockOutlined />
                                            ) : (
                                                <LockOutlined />
                                            )
                                        }
                                        size="small"
                                        onClick={toogleMoveable}
                                    ></Button>
                                </Tooltip>
                                <Tooltip title={translate("general.tool.remove")}>
                                    <Button
                                        className={styles.conciseBtn}
                                        icon={<DeleteOutlined />}
                                        size="small"
                                        onClick={deleteNode}
                                    ></Button>
                                </Tooltip>
                                </>
                            )}
                        </div>
                    </div>
            </li>
            {expand && <>{childsEl}</>}
        </>
    );
};

export interface IProps {
    node: Node;
    className?: string;
    active?: boolean;
    style?: CSSProperties;
    handleClick?: (node: Node) => void;
}
