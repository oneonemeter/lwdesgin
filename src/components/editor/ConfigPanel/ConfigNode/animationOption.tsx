import { Cell, Node } from "@antv/x6";
import { message } from "antd";
import EditorGraph from "../../graph";
import { translate } from "/@/utils/translate";

// 用于筛选生成配置动效的右侧属性栏
const needAmplitude = ["upDown", "leftRight"];
const needColor = ["color"];
const needLoop = ["upDown", "leftRight"];
const needInterval = ["upDown", "leftRight", "flashing"];

// 切换颜色时缓存上一个颜色，当取消当前动画产生的颜色时，重置颜色到上一个缓存颜色，而不是透明。
export const colorCache = new WeakMap();
const recoverColor = (node: Cell) => {
    const prevColor: string | undefined | null = colorCache.get(node);
    node.setAttrs({ body: { fill: prevColor || "transparent" } });
    const childs = node.getChildren();
    if (childs) {
        childs.forEach((child) => {
            const prevColor: string | undefined | null = colorCache.get(child);
            child.setAttrs({ body: { fill: prevColor || "transparent" } });
        });
    }
};

const setNodeVisible=(nodeId: string, visible: boolean)=>{
    const graphEle = EditorGraph.graph.options.container as HTMLElement;
    const nodeEle = graphEle?.querySelector(`.x6-cell[data-cell-id="${nodeId}"]`) as HTMLElement;
    if (!nodeEle){
        return;
    } 
    nodeEle.style.display = visible ? "block" : "none";
}
const rotateTimerMap = new WeakMap();
const flashingTimerMap = new WeakMap();
export const weakPosition = new WeakMap();

const stopPositionAnim = (cell: Cell) => {
    const timer = rotateTimerMap.get(cell);
    if (timer) {
        cancelAnimationFrame(timer);
        rotateTimerMap.delete(cell);
    }
    const pos = weakPosition.get(cell);
    if (pos && cell.isNode()) {
        cell.position(pos.x, pos.y);
    }
};

const startPositionAnim = (
    cell: Node,
    interval: number,
    amplitude: number,
    axis: "x" | "y"
) => {
    stopPositionAnim(cell);
    const current = cell.position();
    if (!weakPosition.get(cell)) {
        weakPosition.set(cell, { x: current.x, y: current.y });
    }
    const origin = weakPosition.get(cell);
    if (!origin) {
        return;
    }
    const duration = Math.max(interval || 0, 1);
    const start = performance.now();
    const tick = (now: number) => {
        const t = ((now - start) % duration) / duration;
        const offset = amplitude * Math.sin(t * 2 * Math.PI);
        if (axis === "y") {
            cell.position(origin.x, origin.y - offset);
        } else {
            cell.position(origin.x - offset, origin.y);
        }
        rotateTimerMap.set(cell, requestAnimationFrame(tick));
    };
    rotateTimerMap.set(cell, requestAnimationFrame(tick));
};

const runPositionAnim = (
    checked: boolean,
    cell: Node,
    interval: number,
    amplitude: number,
    axis: "x" | "y"
) => {
    const targets: Node[] = cell.isNode() ? [cell] : [];
    const childs = cell.getChildren();
    if (childs?.length) {
        childs.forEach((child) => {
            if (child.isNode()) {
                targets.push(child);
            }
        });
    }
    targets.forEach((target) => {
        if (checked) {
            startPositionAnim(target, interval, amplitude, axis);
        } else {
            stopPositionAnim(target);
        }
    });
};

const animationEffectsArr = [
    {
        key: "upDown",
        name: "animation.effect.upDown",
        fnc(checked, cell: Node, interval: number, amplitude: number = 20) {
            runPositionAnim(checked, cell, interval, amplitude, "y");
        },
    },
    {
        key: "leftRight",
        name: "animation.effect.leftRight",
        fnc(
            checked: boolean,
            cell: Node,
            interval: number,
            amplitude: number = 20
        ) {
            runPositionAnim(checked, cell, interval, amplitude, "x");
        },
    },
    {
        key: "color",
        name: "animation.effect.color",
        fnc(
            checked: boolean,
            cell: Cell,
            interval: number,
            color: string = "ffffff"
        ) {
            const childs = cell.getChildren();
            if(rotateTimerMap.get(cell)){
               setTimeout(()=>cancelAnimationFrame(rotateTimerMap.get(cell)),0);
            }
            if (childs?.length) {
                childs.forEach((child) => {
                    const prevColor: string | undefined | null =
                        colorCache.get(child);
                    if (
                        child.attr("body/fill") &&
                        Array.isArray((child.attr("body/fill") as LooseObject)?.stops)
                    ) {
                        return message.warning(
                            translate("animation.gradientUnsupported")
                        );
                    }
                    if (checked) {
                        child.attr("body/fill",color);
                    }else{
                        child.attr("body/fill",prevColor);
                    }
                });
            } else {
                if (!colorCache.get(cell)) {
                    colorCache.set(cell, cell.attr("body/fill"));
                }
                const prevColor: string | undefined | null =
                    colorCache.get(cell);
                if (
                    cell.attr("body/fill") &&
                    Array.isArray((cell.attr("body/fill") as LooseObject)?.stops)
                ) {
                    return message.warning(
                        translate("animation.gradientUnsupported")
                    );
                }
                // const stop: LooseObject = cell.transition("attrs/body/fill", color, {
                //     delay: 0,
                //     duration: 0,
                //     interp: Interp.color,
                // });
                // const close = () => {
                //     setTimeout(stop, 0);
                //     cell.setAttrs({
                //         body: { fill: prevColor || "transparent" },
                //     });
                // };
                if (checked) {
                    cell.attr("body/fill",color);
                }else{
                    cell.attr("body/fill",prevColor);
                }
            }
        },
    },
    // {
    //     key: "flashing",
    //     name: "闪烁",
    //     fnc(checked: boolean, cell: Cell, interval: number) {
    //         if (!cell.isNode()) return
    //         const childs = cell.getChildren();
    //         console.log('cell', cell)
    //         if (checked) {
    //             recoverColor(cell);
    //             if (childs?.length) {
    //                 childs.forEach((child) => {
    //                     addInterval(child, interval);
    //                 });
    //             }
    //             // cell.setVisible(false)

    //             // console.log(cell.getPorts())
    //             // cell.removePorts(cell.getPorts())
    //             // cell.setVisible(true)
    //             addInterval(cell, interval);
    //         } else {
    //             if (childs?.length) {
    //                 childs.forEach((child) => {
    //                     closeInterval(child);
    //                 });
    //             }
    //             closeInterval(cell);
    //         }
    //     },
    // },
    {
        key: "hide",
        name: "animation.effect.hide",
        fnc(checked: boolean, cell: Cell, interval: number) {
           // console.log("hide", checked, cell);
            const childs = cell.getChildren();
            const newData = { ...cell.data };
            const newVisible = !checked;
          //  newData.visible = newVisible;
         //   if (checked) {
            if(rotateTimerMap.get(cell)){
                setTimeout(()=>cancelAnimationFrame(rotateTimerMap.get(cell)),0);
             }
            if(newData.visible == true || newData.visible==null){
               // setNodeVisible(cell.id,newVisible)
                cell.setVisible(newVisible)
                if (childs?.length) {
                    childs.forEach((child) => {
                        const childData = { ...child.data };
                     //   childData.visible = newVisible;
                        if (child.isNode()) {
                           // setNodeVisible(child.id,!checked);
                            child.setVisible(!checked);
                        }
                    });
                }
            }
            
            // } else {
            //     if (childs?.length) {
            //         childs.forEach((child) => {
            //             child.setVisible(true);
            //         });
            //     }
            //     cell.setVisible(true);
            // }
        },
    },
    {
        key: "rotate",
        name: "animation.effect.rotate",
        fnc(checked: boolean, cell: Cell, interval: number) {
            if (cell.isNode()) {
                const callback = () => {
                    if (rotateTimerMap.get(cell)) {
                        cancelAnimationFrame(rotateTimerMap.get(cell));
                    }
                    if (checked) {
                        cell.rotate(5);
                        rotateTimerMap.set(
                            cell,
                            requestAnimationFrame(callback)
                        );
                    } else {
                        cancelAnimationFrame(rotateTimerMap.get(cell));
                    }
                };
                if (checked) {
                    rotateTimerMap.set(cell, requestAnimationFrame(callback));
                } else {
                    cancelAnimationFrame(rotateTimerMap.get(cell));
                }
            }
        },
    },
];

export {
    animationEffectsArr,
    needAmplitude,
    needColor,
    needLoop,
    needInterval,
};
export const clearAllAnimatIntervalBycell = (cell) => {
    const childs = cell.getChildren();
    const newData = { ...cell.data };
    const newVisible = true;
    //newData.visible = newVisible;
    //   if (checked) {
    // if(newData.visible == true || newData.visible==null){
    //     setNodeVisible(cell.id,newVisible)
    //     if (childs?.length) {
    //         childs.forEach((child) => {
    //             const childData = { ...child.data };
    //           //  childData.visible = newVisible;
    //             if (child.isNode()) {
    //                 setNodeVisible(child.id,true);
    //             }
    //         });
    //     }
    // }
    recoverColor(cell);
    clearIntervals(rotateTimerMap, cell);
    clearIntervals(flashingTimerMap, cell, true);
    // rotateTimerMap.delete(cell);
};

const clearIntervals = (map, cell, needSetVisible?) => {
    let clear;
    if (!needSetVisible) clear = cancelAnimationFrame;
    else clear = clearInterval;
    if (map?.get(cell)) {
        clear(map.get(cell));
        map.set(cell, null);
        needSetVisible && cell.setVisible(true);
    }
    const childs = cell.getChildren();
    if (childs) {
        childs.forEach((child) => {
            if (map?.get(child)) {
                clear(map.get(child));
                map.set(child, null);
                needSetVisible && child.setVisible(true);
            }
        });
    }
};
const addInterval = (cell, interval) => {
    const timer = setInterval(() => {
        cell.toggleVisible();
        flashingTimerMap?.set(cell, timer);
    }, interval);
};
export const closeInterval = (cell: Cell) => {
    if (flashingTimerMap.get(cell) != null) {
        clearInterval(flashingTimerMap.get(cell));
        flashingTimerMap.set(cell, null);
        cell.setVisible(true)
    }
    const childs = cell.getChildren();
    if (childs == null) return
    childs.forEach((child) => {
        if (flashingTimerMap.get(child) != null) {
            clearInterval(flashingTimerMap.get(child));
            flashingTimerMap.set(child, null);
            cell.setVisible(true)
        }
    });
};
