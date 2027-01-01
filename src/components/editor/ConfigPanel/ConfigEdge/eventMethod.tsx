import { EdgeView, Vector } from "@antv/x6";
import EditorGraph from "../../graph";
import {
    advanceTokenDistance,
    Animation,
    distanceToRatio,
    EDGE_TOKEN_POINTS,
    flowDashOffset,
} from "./animationOption";

const changeEdgeDataEvent = (graph) => {
    graph?.on("edge:change:data", function ({ edge, current }) {
        if (current?.values?.animation) {
            EditorGraph.graph.trigger("signal", edge);
        }
    });
};

export const animationFn = (edgeView: EdgeView, animation: Animation) => {
    if (animation?.value) {
        startEdgeAnimation(edgeView, animation);
    } else {
        closeInterval(edgeView);
    }
};

/** 每条边的停止函数都存在这里，closeInterval 统一取消 */
const stopFnMap = new WeakMap<EdgeView, () => void>();

export const closeInterval = (edgeView: EdgeView) => {
    const stop = stopFnMap.get(edgeView);
    if (stop) stop();
};

const SVG_NS = "http://www.w3.org/2000/svg";
const MAX_TOKENS = 12; // 防止频率过小导致运动点堆积

/** 水珠：上尖下圆的水滴形 */
const dropPath = (r: number) => {
    const R = Math.max(1, r);
    return [
        `M 0 ${-2 * R}`,
        `C ${0.8 * R} ${-0.8 * R} ${R} ${-0.4 * R} ${R} ${0.3 * R}`,
        `A ${R} ${R} 0 1 1 ${-R} ${0.3 * R}`,
        `C ${-R} ${-0.4 * R} ${-0.8 * R} ${-0.8 * R} 0 ${-2 * R}`,
        "Z",
    ].join(" ");
};

/** 箭头：指向运动方向（+x），运动时随路径旋转 */
const arrowPath = (r: number) => {
    const R = Math.max(1, r) * 1.6;
    return [
        `M ${R} 0`,
        `L ${-R * 0.7} ${R * 0.8}`,
        `L ${-R * 0.35} 0`,
        `L ${-R * 0.7} ${-R * 0.8}`,
        "Z",
    ].join(" ");
};

const createToken = (animation: Animation): Element => {
    const { point, r, pointcolor, width, height, x, y } = animation;
    switch (point) {
        case "rect":
            return Vector.create("rect", {
                x: x ?? -width / 2,
                y: y ?? -height / 2,
                width,
                height,
                fill: pointcolor,
            }).node;
        case "waterDrop":
            return Vector.create("path", {
                d: dropPath(r),
                fill: pointcolor,
            }).node;
        case "arrow":
            return Vector.create("path", {
                d: arrowPath(r),
                fill: pointcolor,
            }).node;
        case "circle":
        default:
            return Vector.create("circle", {
                r,
                fill: pointcolor,
            }).node;
    }
};

const getEdgeLinePath = (edgeView: EdgeView): SVGPathElement | null => {
    if (typeof edgeView.container?.querySelector !== "function") return null;
    const container = edgeView.container as Element;
    return (
        container.querySelector<SVGPathElement>('path[data-selector="line"]') ||
        container.querySelector<SVGPathElement>("path")
    );
};

/** 取连线渲染路径的 d，用于水流/呼吸的叠加线 */
const getEdgePathD = (edgeView: EdgeView): string | null => {
    return getEdgeLinePath(edgeView)?.getAttribute("d") ?? null;
};

/** 连线实际长度（px）；路径尚未渲染时按比例采样估算 */
const getEdgeLength = (edgeView: EdgeView): number => {
    const path = getEdgeLinePath(edgeView);
    const d = path?.getAttribute("d");
    if (path && d && typeof path.getTotalLength === "function") {
        try {
            const length = path.getTotalLength();
            if (length > 0) return length;
        } catch {
            // 忽略，走采样兜底
        }
    }
    let length = 0;
    let prev: { x: number; y: number } | null = null;
    try {
        for (let i = 0; i <= 64; i++) {
            const point = edgeView.getPointAtRatio(i / 64);
            if (prev) {
                length += Math.hypot(point.x - prev.x, point.y - prev.y);
            }
            prev = point;
        }
    } catch {
        return 0;
    }
    return length;
};

const startEdgeAnimation = (edgeView: EdgeView, animation: Animation) => {
    closeInterval(edgeView);
    if (!EditorGraph.graph.hasCell(edgeView.cell)) return;

    const container = edgeView.container as Element;
    const timeLength = Math.max(100, animation.timeLength || 4000);
    const tokens: { el: Element; distance: number }[] = [];
    const overlays: Element[] = [];
    let spawnTimer: ReturnType<typeof setInterval> | undefined;
    let rafId = 0;
    let stopped = false;
    let lastNow = 0;
    const startTime = performance.now();

    const isToken = EDGE_TOKEN_POINTS.includes(animation.point);
    if (isToken) {
        const spawn = () => {
            if (stopped) return;
            if (!EditorGraph.graph.hasCell(edgeView.cell)) return;
            if (tokens.length >= MAX_TOKENS) return;
            const el = createToken(animation);
            el.setAttribute("pointer-events", "none");
            container.appendChild(el);
            tokens.push({ el, distance: 0 });
        };
        spawn();
        spawnTimer = setInterval(spawn, Math.max(100, animation.frequency || 500));
    }

    const stop = () => {
        stopped = true;
        cancelAnimationFrame(rafId);
        if (spawnTimer) clearInterval(spawnTimer);
        tokens.forEach((token) => token.el.remove());
        overlays.forEach((overlay) => overlay.remove());
        stopFnMap.delete(edgeView);
    };
    stopFnMap.set(edgeView, stop);

    const tick = (now: number) => {
        if (stopped) return;
        if (!EditorGraph.graph.hasCell(edgeView.cell)) {
            stop();
            return;
        }
        const dt = lastNow ? now - lastNow : 16;
        lastNow = now;
        // 运动点沿路径按恒定线速度推进（与边长度无关）
        if (tokens.length > 0) {
            const edgeLength = getEdgeLength(edgeView);
            for (let i = tokens.length - 1; i >= 0; i--) {
                const token = tokens[i];
                token.distance = advanceTokenDistance(
                    token.distance,
                    animation.speed,
                    dt
                );
                if (edgeLength <= 0) continue; // 连线尚未渲染，等下一帧
                if (token.distance >= edgeLength) {
                    token.el.remove();
                    tokens.splice(i, 1);
                    continue;
                }
                try {
                    const ratio = distanceToRatio(token.distance, edgeLength);
                    const point = edgeView.getPointAtRatio(ratio);
                    if (
                        animation.point === "arrow" ||
                        animation.point === "waterDrop"
                    ) {
                        const eps = Math.min(0.5, 2 / edgeLength);
                        const from = edgeView.getPointAtRatio(
                            Math.max(0, ratio - eps)
                        );
                        const to = edgeView.getPointAtRatio(
                            Math.min(1, ratio + eps)
                        );
                        const angle =
                            (Math.atan2(to.y - from.y, to.x - from.x) * 180) /
                            Math.PI;
                        token.el.setAttribute(
                            "transform",
                            `translate(${point.x}, ${point.y}) rotate(${angle})`
                        );
                    } else {
                        token.el.setAttribute(
                            "transform",
                            `translate(${point.x}, ${point.y})`
                        );
                    }
                } catch {
                    // 连线渲染中暂不可取点，跳过本帧
                }
            }
        }
        // 水流 / 呼吸叠加线：连线渲染完成后惰性创建（导入初期路径可能尚未就绪）
        if (!isToken && overlays.length === 0) {
            const d = getEdgePathD(edgeView);
            if (d) {
                const path = document.createElementNS(SVG_NS, "path");
                path.setAttribute("d", d);
                path.setAttribute("fill", "none");
                path.setAttribute("stroke", animation.pointcolor);
                path.setAttribute(
                    "stroke-width",
                    String(Math.max(1, animation.r))
                );
                if (animation.point === "flow") {
                    path.setAttribute("stroke-dasharray", "8 6");
                    path.setAttribute("stroke-linecap", "round");
                }
                path.setAttribute("pointer-events", "none");
                container.appendChild(path);
                overlays.push(path);
            }
        }
        // 叠加线动画
        overlays.forEach((overlay) => {
            if (animation.point === "flow") {
                const d = getEdgePathD(edgeView);
                if (d) overlay.setAttribute("d", d);
                overlay.setAttribute(
                    "stroke-dashoffset",
                    String(flowDashOffset(now - startTime, animation.speed))
                );
            } else if (animation.point === "breath") {
                const phase = (now % timeLength) / timeLength;
                const opacity =
                    0.2 + 0.8 * (0.5 + 0.5 * Math.sin(phase * Math.PI * 2));
                overlay.setAttribute("opacity", String(opacity));
            }
        });
        rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
};

export { changeEdgeDataEvent };
