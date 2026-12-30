import { Cell, EdgeView, Vector, Node, Graph } from "@antv/x6";
import { message } from "antd";
import EditorGraph from "../../../graph";
import { animationFn } from "../../ConfigEdge/eventMethod";
import { IAnimations } from "../animation";
import {
    animationEffectsArr,
    clearAllAnimatIntervalBycell,
    colorCache,
    weakPosition,
} from "../animationOption";
import { EventAttr, eventType } from ".";
import { debounce } from "lodash";
import { translate } from "/@/utils/translate";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import { getConfigValue } from "/@/utils/bindOptionProcess";

const signalEvent = (graph) => {
    graph?.on("signal", (cell) => {
        if (cell?.isEdge()) {
            const currentCellData: LooseObject = cell.getData();
            const animation = currentCellData?.values?.animation;
            const view = graph.findViewByCell(cell) as EdgeView;
            if (view && animation) {
                if(isRuntimeMode()){
                    animationFn(view, animation);
                }
            }
        }
        if (cell?.isNode()) {
            const prevData: LooseObject = cell.getData();
            if (!prevData?.values?.animation) return;
            const { animation } = prevData.values;
            const { effect } = animation;
            const item = animationEffectsArr.find((eft) => {
                return eft.key == effect;
            });
            eventTrigger(item, effect, cell, animation, graph);
        }
    });
};

const soundPlay = (checked: boolean, id: string, urlValue: string) => {
    const inner = isRuntimeMode();
    if(inner){
        const node = EditorGraph.graph.findViewByCell(id);
        const strArr = urlValue.split(".").pop();
        const audioFormate = ["mp3", "wma", "rm", "wav", "mid", "ape", "flac"];
        if (!strArr || !audioFormate.includes(strArr?.toLowerCase())) return;
        if (node?.cell) {
            const prevSound: LooseObject = document.getElementById(node.cell.id);
            const nowAudio = document.getElementById(node.cell.id+ "audio")
            if (!prevSound) {
                const sound = document.createElement("audio");
                sound.innerText =
                    "Your browser does not support the audio element.";
                const url = document.createAttribute("src");
                const id = document.createAttribute("id");
                url.value = urlValue;
                id.value = node.cell.id+ "audio";
                sound.setAttributeNode(url);
                sound.setAttributeNode(id);
                if(checked){
                    if(nowAudio){
                        const parent = nowAudio.parentElement;
                        parent?.removeChild(nowAudio);
                        document.body.appendChild(sound);
                        sound?.play();
                    }else{
                        document.body.appendChild(sound);
                        sound?.play();
                    }
                }else{
                    sound?.pause();
                    if(nowAudio){
                        const parent = nowAudio.parentElement;
                        parent?.removeChild(nowAudio);
                    }
                }
            } else {
                const sound = document.createElement("audio");
                sound.innerText =
                    "Your browser does not support the audio element.";
                const url = document.createAttribute("src");
                const id = document.createAttribute("id");
                url.value = urlValue;
                id.value = node.cell.id + "audio";
                sound.setAttributeNode(url);
                sound.setAttributeNode(id);
                if(checked){
                    if(nowAudio){
                        const parent = nowAudio.parentElement;
                        parent?.removeChild(nowAudio);
                        document.body.appendChild(sound);
                        sound?.play();
                    }else{
                        prevSound.appendChild(sound);
                        sound?.play();
                    }
                }else{
                    sound?.pause();
                    if(nowAudio){
                        const parent = nowAudio.parentElement;
                        parent?.removeChild(nowAudio);
                    }
                }
            }
        }
    }
};

const changeNodeDataEvent = (graph) => {
    function handler({ node }) {
        const nodeData = node.getData();

        if (nodeData?.values?.animation) {
            const { values } = nodeData;
            const { animation } = values;
            const { value } = animation;
            isShow(value, node, animation);
        }
        if (nodeData?.values?.soundData) {
            const { soundUrl, value } = nodeData.values.soundData;
            const matchValue = nodeData.values.soundData.config ? getConfigValue(nodeData.values.soundData) : value;
            soundUrl && soundPlay(matchValue, node.id, soundUrl);
        }
    }

    graph?.on("node:change:data", function ({ node, current }) {
        // 监听事件，触发动画
        if (current?.values?.animation) {
            const { values } = current;
            const { animation } = values;
            const { value } = animation;
            isShow(value, node, animation);
        }
        if (current?.values?.soundData) {
            const { soundUrl, value } = current.values.soundData;
            const matchValue = current.values.soundData.config ? getConfigValue(current.values.soundData) : value;
            soundUrl && soundPlay(matchValue, node.id, soundUrl);
        }
    });
    graph?.on("node:added", handler);
};

const isShow = (checked: boolean, node: Node, animation: IAnimations) => {
    const { effect, interval, config } = animation;
    if (config != null) {
        // 有config时，直接触发signal，用于动画展示
        EditorGraph.graph.trigger("signal", node);
    } else {
        if (!checked) {
            const item = animationEffectsArr.find((eft) => {
                return eft.key == effect;
            });
            item?.fnc(false, node, interval);
            node.off?.("transition:complete");
        } else {
            EditorGraph.graph.trigger("signal", node);
        }
    }
};

const eventTrigger = (
    item,
    cellEffect: string,
    node: Node,
    animation: IAnimations,
    graph: Graph
) => {
    const { amplitude, interval, loopFor, color, value } = animation;
    try {
        item?.fnc(false, node, interval);
    } catch (e) {
        console.warn("stop animation failed", e);
    }
    node.off?.("transition:complete");
    clearAllAnimatIntervalBycell(node);
    // 根据config处理value
    const matchValue = animation.config ? getConfigValue(animation) : value;
    const inner = isRuntimeMode();
    if(inner){
        switch (cellEffect) {
            case "leftRight":
            case "upDown":
                //如果播放动画，则先清空位置属性
                clearAllAnimatIntervalBycell(node);
                if(matchValue){
                    weakPosition.delete(node);
                    const childs = node.getChildren();
                    if (childs?.length) {
                        childs.forEach((child: LooseObject)=>{
                            weakPosition.delete(child);
                        })
                    }
                }
                item.fnc(matchValue, node, interval, amplitude);
                if (loopFor) {
                    node.on("transition:complete", () => {
                        item.fnc(matchValue, node, interval, amplitude);
                    });
                } else {
                    node.off("transition:complete");
                    setTimeout(() => {
                        node.setData(
                            { values: { animation: { value: false } } },
                            { silent: true }
                        );
                    }, 0);
                }
                break;
            case "color":
                clearAllAnimatIntervalBycell(node);
                node.off("transition:complete");
                item.fnc(matchValue, node, interval, color);
                break;
            case "flashing":
            case "hide":
            case "rotate":
                clearAllAnimatIntervalBycell(node);
                //如果播放动画，则先清空位置属性
                node.off("transition:complete");
                item.fnc(matchValue, node, interval);
                break;
    
            default:
                clearAllAnimatIntervalBycell(node);
                node.off("transition:complete");
                item.fnc(matchValue, node, interval, color);
                break;
        }
    }
    
    
};

// graph event

interface IGraphData {
    graph: Graph;
    cell: Cell;
}
const runJsOnce = (cell, scriptText) => {
    const graphData: IGraphData = {
        graph: EditorGraph.graph,
        cell,
    };
    (window as LooseObject).graphData = graphData;
    const runJs = new Function(scriptText);
    runJs();
    message.success(translate("event.scriptSuccess"));
};

const triggerFn = function (
    cell: Cell,
    eventType: eventType | undefined = undefined
) {
    const prevData: LooseObject = cell.getData();
    if (prevData?.values?.eventAttr) {
        const { eventOptions } = prevData.values.eventAttr as EventAttr;
        if (eventOptions?.length > 0) {
            eventOptions.forEach((eventOption) => {
                if (eventOption.type !== eventType && eventType != undefined)
                    return;
                switch (eventOption.behavior) {
                    case "openUrl":
                        if (eventOption.url) {
                            const { url } = eventOption;
                            debounce(() => {
                                window.open(url);
                            }, 200)();
                        }
                        break;
                    case "runJs":
                        if (eventOption.scriptText) {
                            try {
                                runJsOnce(cell, eventOption.scriptText);
                            } catch (error) {
                                message.error(translate("event.runjs.err"));
                            }
                        }
                        break;
                }
            });
        }
    }
};
let TimeFn;

const nodeClickOrDbClickEvent = (
    graph: Graph,
    eventType: eventType
) => {
    eventType == "click" &&
        graph?.on("node:click", ({ cell }) => {
            clearTimeout(TimeFn);
            TimeFn = setTimeout(function () {
                triggerFn(cell, eventType);
            }, 200);
        });
    eventType == "dblclick" &&
        graph?.on("node:dblclick", ({ cell }) => {
            clearTimeout(TimeFn);
            triggerFn(cell, eventType);
        });
};

const animationInit = (graph: Graph): void => {
    const cells = graph?.getCells();
    const inner = isRuntimeMode();
    if(inner){
        cells?.forEach((cell) => {
            const data = cell.getData();

            if (data?.values?.soundData) {
                const { values } = data;
                const { soundData } = values;
                const { soundUrl, value, effect } = soundData;
                
                const matchValue = soundData?.config ? getConfigValue(soundData) : value;
                soundUrl && soundPlay(matchValue, cell.id, soundUrl);
            }
            if(data?.values?.animation){
                const { values } = data;
                const { animation } = values;
                const { value, effect } = animation;
                
                if (effect === "color" && value === true) {
                    const childsAndCell = [cell].concat(cell.getChildren() || []);
                    childsAndCell.forEach((child) => {
                        const prevColor = colorCache.get(child);
                        child.setAttrs({
                            body: { fill: prevColor || "transparent" },
                        });
                    });
                }
                cell.isNode() && isShow(value, cell, animation);
                cell.isEdge() && graph.trigger("signal", cell);
            }
        });
    }
};
export {
    isShow,
    soundPlay,
    eventTrigger,
    signalEvent,
    changeNodeDataEvent,
    nodeClickOrDbClickEvent,
    triggerFn,
    runJsOnce,
    animationInit,
};
