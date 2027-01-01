import { describe, expect, it } from "vitest";
import {
    advanceTokenDistance,
    distanceToRatio,
    flowDashOffset,
    normalizeEdgeAnimation,
    EDGE_DASH_CYCLE,
    EDGE_MOTION_POINTS,
    EDGE_TOKEN_POINTS,
} from "/@/components/editor/ConfigPanel/ConfigEdge/animationOption";

describe("边动画归一化", () => {
    it("无配置时返回默认值（圆点、未播放）", () => {
        const animation = normalizeEdgeAnimation(null);
        expect(animation.point).toBe("circle");
        expect(animation.value).toBe(false);
        expect(animation.pointcolor).toBe("#e14689");
        expect(animation.frequency).toBe(500);
        expect(animation.timeLength).toBe(4000);
        expect(animation.speed).toBe(120);
    });

    it("清除旧工程的条件配置，开关值直接由 value 控制", () => {
        const animation = normalizeEdgeAnimation({
            value: 1,
            dataType: "boolean",
            config: {
                behavior: "switch",
                condition: [true],
            },
            point: "circle",
        } as never);
        expect(animation.value).toBe(true);
        expect(animation.config).toBeUndefined();
        expect(animation.dataType).toBe("boolean");
    });

    it("非法运动效果回退为圆点，合法值保留", () => {
        expect(
            normalizeEdgeAnimation({ point: "unknown" as never }).point
        ).toBe("circle");
        for (const point of EDGE_MOTION_POINTS) {
            expect(normalizeEdgeAnimation({ point }).point).toBe(point);
        }
    });

    it("运动效果类型划分：水珠/箭头为沿线运动点，水流/呼吸为叠加线", () => {
        expect(EDGE_TOKEN_POINTS).toEqual(["circle", "rect", "waterDrop", "arrow"]);
        expect(EDGE_MOTION_POINTS).toContain("flow");
        expect(EDGE_MOTION_POINTS).toContain("breath");
    });

    it("保留用户自定义的颜色与时长", () => {
        const animation = normalizeEdgeAnimation({
            pointcolor: "#00ff00",
            timeLength: 2000,
        });
        expect(animation.pointcolor).toBe("#00ff00");
        expect(animation.timeLength).toBe(2000);
    });

    it("非法速度回退默认值，合法速度保留", () => {
        expect(normalizeEdgeAnimation({ speed: 0 }).speed).toBe(120);
        expect(normalizeEdgeAnimation({ speed: -10 }).speed).toBe(120);
        expect(normalizeEdgeAnimation({ speed: Number.NaN }).speed).toBe(120);
        expect(normalizeEdgeAnimation({ speed: 300 }).speed).toBe(300);
    });
});

describe("边运动速度与连线长度无关", () => {
    it("运动点每帧推进距离只由速度与时间决定，与边长度无关", () => {
        const dt = 16;
        // 同样 16ms 内，短边与长边的运动点前进像素数相同（120px/s → 1.92px）
        const step = advanceTokenDistance(0, 120, dt);
        expect(step).toBeCloseTo(1.92, 5);
        // 换算成比例后，长边进度更小，但线速度一致
        const shortRatio = distanceToRatio(step, 100);
        const longRatio = distanceToRatio(step, 1000);
        expect(shortRatio * 100).toBeCloseTo(1.92, 5);
        expect(longRatio * 1000).toBeCloseTo(1.92, 5);
    });

    it("速度可调，长边完成整段的时间与长度成正比", () => {
        let distance = 0;
        let frames = 0;
        while (distance < 500) {
            distance = advanceTokenDistance(distance, 100, 16);
            frames++;
        }
        // 100px/s 走 500px 需要 5s，约 312.5 帧（每帧 1.6px）
        expect(frames).toBe(Math.ceil(500 / 1.6));
        expect(distanceToRatio(distance, 500)).toBe(1);
    });

    it("单帧间隔过长时封顶，避免切回页面时运动点瞬移", () => {
        expect(advanceTokenDistance(0, 100, 10000)).toBeCloseTo(10, 5);
        expect(advanceTokenDistance(0, 100, -5)).toBe(0);
    });

    it("水流虚线偏移按线速度推进，与边长度无关", () => {
        // 100px/s → 1s 走 100px，对虚线周期取模
        expect(flowDashOffset(1000, 100)).toBeCloseTo(
            -(100 % EDGE_DASH_CYCLE),
            5
        );
        expect(flowDashOffset(500, 100)).toBeCloseTo(
            -(50 % EDGE_DASH_CYCLE),
            5
        );
        expect(flowDashOffset(1000, 200)).toBeCloseTo(
            -(200 % EDGE_DASH_CYCLE),
            5
        );
    });
});
