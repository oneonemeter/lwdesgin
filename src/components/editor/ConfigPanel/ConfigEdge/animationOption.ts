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
    timeLength: number;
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
        value: Boolean(raw?.value),
        config: undefined,
        dataType: "boolean",
    };
};
