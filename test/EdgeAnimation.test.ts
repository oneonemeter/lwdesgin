import { describe, expect, it } from "vitest";
import {
    normalizeEdgeAnimation,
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
});
