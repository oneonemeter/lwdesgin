export type EdgeMotionPoint =
    | "circle"
    | "rect"
    | "waterDrop"
    | "arrow"
    | "flow"
    | "breath";

export const EDGE_MOTION_POINTS: EdgeMotionPoint[] = [
    "circle",
    "rect",
    "waterDrop",
    "arrow",
    "flow",
    "breath",
];

/** 圆点 / 水珠 / 箭头等沿连线运动的类型 */
export const EDGE_TOKEN_POINTS: EdgeMotionPoint[] = [
    "circle",
    "rect",
    "waterDrop",
    "arrow",
];

export interface Animation {
    value: boolean;
    point: EdgeMotionPoint;
    pointcolor: string;
    r: number;
    x: number;
    y: number;
    width: number;
    height: number;
    frequency: number;
    /** 呼吸效果的脉动周期（ms）；运动点/水流改用 speed 控制速度 */
    timeLength: number;
    /** 运动速度（px/s），与连线长度无关，所有边保持同一线速度 */
    speed: number;
    /** 兼容旧工程的条件配置；新配置不再生成，开关值直接由 value 控制 */
    config?: Record<string, unknown>;
    dataType?: string;
}

export const defaultEdgeAnimation: Animation = {
    value: false,
    point: "circle",
    pointcolor: "#e14689",
    r: 2,
    x: -2,
    y: -1.5,
    width: 4,
    height: 3,
    frequency: 500,
    timeLength: 4000,
    speed: 120,
};

/** 水流虚线周期（dash 8 + gap 6，单位 px） */
export const EDGE_DASH_CYCLE = 14;

const normalizeSpeed = (speed?: unknown): number => {
    const n = Number(speed);
    return Number.isFinite(n) && n > 0 ? n : defaultEdgeAnimation.speed;
};

/**
 * 运动点按恒定线速度推进一帧，返回新的已行进像素距离。
 * 距离只与 speed 和耗时有关，与连线长度无关，因此长边不会被加速。
 */
export const advanceTokenDistance = (
    distance: number,
    speed: number,
    dtMs: number
): number => {
    const dt = Math.min(Math.max(Number.isFinite(dtMs) ? dtMs : 0, 0), 100);
    return distance + (normalizeSpeed(speed) * dt) / 1000;
};

/** 像素距离换算为路径比例（用于 getPointAtRatio） */
export const distanceToRatio = (distance: number, edgeLength: number) => {
    if (!(edgeLength > 0)) return 0;
    return Math.max(0, Math.min(1, distance / edgeLength));
};

/** 水流虚线偏移（px）：按线速度流动，与连线长度无关 */
export const flowDashOffset = (elapsedMs: number, speed: number) => {
    const px = (Math.max(0, elapsedMs) * normalizeSpeed(speed)) / 1000;
    return -(px % EDGE_DASH_CYCLE);
};

/** 读取旧/新工程数据并归一化：开关直接由 value 控制，清除旧的条件配置 */
export const normalizeEdgeAnimation = (
    raw?: Partial<Animation> | null
): Animation => {
    const point: EdgeMotionPoint = EDGE_MOTION_POINTS.includes(
        raw?.point as EdgeMotionPoint
    )
        ? (raw?.point as EdgeMotionPoint)
        : defaultEdgeAnimation.point;
    return {
        ...defaultEdgeAnimation,
        ...raw,
        point,
        speed: normalizeSpeed(raw?.speed),
        value: Boolean(raw?.value),
        config: undefined,
        dataType: "boolean",
    };
};
