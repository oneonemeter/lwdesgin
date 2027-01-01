import { describe, expect, it } from "vitest";
import { edgeDefaultOptions } from "/@/options/edgeOptions";

describe("default edge style", () => {
    it("默认连线颜色与 draw.io 一致（黑色）", () => {
        expect(edgeDefaultOptions.stroke).toBe("#000000");
        expect(edgeDefaultOptions.strokeWidth).toBe(1);
    });
});
