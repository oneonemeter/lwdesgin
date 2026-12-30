import { EdgeView, Graph, Shape, Vector } from "@antv/x6";
import EditorGraph from "../../graph";
import { Animation } from "./animation";
import { getConfigValue } from "/@/utils/bindOptionProcess";
const changeEdgeDataEvent = (graph) => {
    graph?.on("edge:change:data", function ({ edge, current }) {
        if (current?.values?.animation) {
            EditorGraph.graph.trigger("signal", edge);
        }
    });
};

const animationFn = (edgeView: EdgeView, animation: Animation) => {
    if (animation?.config ? getConfigValue(animation) : animation.value) {
        addInterval(edgeView, animation);
    } else {
        closeInterval(edgeView);
    }
};
const timerMap = new WeakMap();
const addInterval = (edgeView: EdgeView, animation: Animation) => {
    const intervalFn = () => {
        if (timerMap?.get(edgeView)) clearTimeout(timerMap.get(edgeView));
        sendTokens(edgeView, animation);
        const timer = setTimeout(intervalFn, animation.frequency);
        timerMap?.set(edgeView, timer);
        if (!EditorGraph.graph.hasCell(edgeView.cell)) {
            clearTimeout(timerMap.get(edgeView));
        }
    };
    intervalFn();
};
export const closeInterval = (edgeView: EdgeView) => {
    if (timerMap?.get(edgeView)) {
        clearTimeout(timerMap.get(edgeView));
        timerMap.set(edgeView, null);
    }
};

const sendTokens = (edgeView: EdgeView, animation: Animation) => {
    const { point, r, pointcolor, width, height, timeLength, x, y } = animation;
    const circleToken = Vector.create(point, {
        r,
        fill: pointcolor,
    });

    const rectToken = Vector.create(point, {
        y,
        x,
        width,
        height,
        fill: pointcolor,
    });
    if (point == "circle") {
        circleToken.appendTo(edgeView.container);
        // edgeView.sendToken(circleToken.node,{
        //     duration: timeLength,
        //     repeatCount: "indefinite"
        // });
    } else if (point == "rect") {
        rectToken.appendTo(edgeView.container);
        // edgeView.sendToken(rectToken.node, {
        //     duration: timeLength,
        //     repeatCount: "indefinite"
        // });
    };
    setTimeout(() => {
        circleToken?.remove();
        rectToken?.remove();
    }, timeLength);
}

export { changeEdgeDataEvent, animationFn };
