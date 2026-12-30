import { translate } from "/@/utils/translate";

/** 画布命令与快捷键、图事件名。 */

/** 分组子节点标记（原 utils/constants 中仅保留该项，云端组件相关已移除） */
export const CLOUDCOMPONENT_GROUPCHILD = "_cloudComponentGroupChild";

export enum SelectType {
    Page = "page",
    Node = "node",
    Edge = "edge",
}

export const Command = {
    Undo: "undo",
    Redo: "redo",
    Copy: "copy",
    Cut: "cut",
    Paste: "paste",
    Remove: "remove",
    Clear: "clear",
    Save: "save",
    SavePng: "savePng",
    Print: "print",
    ToFront: "toFront",
    ToBack: "toBack",
    ToLast: "toLast",
    ToNext: "toNext",
    SelectAll: "selectAll",
    lock: "lock",
    unlock: "unlock",
    connect: "connect",
    group: "group",
    dismissGroup: "dismissGroup",
    upload: "upload",
    uploadGroup: "uploadGroup",
    View: "view",
    Preview: "preview",
    SaveTempLate: "saveTempLate",
    backAppList: "backAppList",
    Export: "export",
    template: "template",
    UpMove: "upMove",
    DownMove: "downMove",
    LeftMove: "leftMove",
    RightMove: "rightMove",
    UpQuickMove: "upQuickMove",
    DownQuickMove: "downQuickMove",
    LeftQuickMove: "leftQuickMove",
    RightQuickMove: "rightQuickMove",
};

export const BindKey = {
    Up: "up",
    Down: "down",
    Left: "left",
    Right: "right",
    Undo: "ctrl+z",
    Redo: "ctrl+y",
    Copy: "ctrl+c",
    Cut: "ctrl+x",
    Paste: "ctrl+v",
    Save: "ctrl+s",
    SavePng: "ctrl+shift+s",
    Print: "ctrl+p",
    ToFront: "ctrl+]",
    ToBack: "ctrl+[",
    Remove: "del",
    Remove2: "backspace",
    Clear: "ctrl+shift+d",
    SelectAll: "ctrl+a",
    Shift: "shift",
};

export const ArrowKeys = {
    upKey: "ArrowUp",
    downKey: "ArrowDown",
    leftKey: "ArrowLeft",
    rightKey: "ArrowRight",
};

export const GraphEvent = {
    onClick: "blank:click",
    onContextMenu: "blank:contextmenu",
    onScale: "scale",
};

export const GraphNodeEvent = {
    onClick: "node:click",
    onDoubleClick: "node:dblclick",
    onContextMenu: "node:contextmenu",
    onChangeData: "node:change:data",
    onMouseEnter: "node:mouseenter",
    onMouseLeave: "node:mouseleave",
};

export const GraphCellEvent = {
    onMouseDown: "cell:mousedown",
    onContextMenu: "cell:contextmenu",
    onDoubleClick: "cell:dblclick",
    transitionComplete: "transition:complete",
    /** 请求右侧配置面板显示指定单元格的属性（用于自身拦截了鼠标事件的组件） */
    onShowConfig: "lw:cell:showconfig",
};

export const GraphEdgeEvent = {
    onContextMenu: "edge:contextmenu",
    onChangeData: "edge:change:data",
};

export const EdgeTypes = [
    { type: "normal", name: translate("general.tool.connector.normal") },
    { type: "smooth", name: translate("general.tool.connector.smooth") },
    { type: "rounded", name: translate("general.tool.connector.rounded") },
    { type: "jumpover", name: translate("general.tool.connector.jumpover") },
];

export const EdgeRouters = [
    { type: "normal", name: translate("general.tool.router.normal") },
    { type: "orth", name: translate("general.tool.router.orth") },
    { type: "oneSide", name: translate("general.tool.router.oneSide") },
    { type: "manhattan", name: translate("general.tool.router.manhattan") },
    { type: "metro", name: translate("general.tool.router.metro") },
];
