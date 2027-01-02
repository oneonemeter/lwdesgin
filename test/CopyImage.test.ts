import { describe, expect, it } from "vitest";
import type { Graph } from "@antv/x6";
import {
    collectSelectionCells,
    computeCopyImageArea,
    createCopyImagePlan,
    expandImageRect,
    filterCellsInPage,
    intersectImageRects,
    normalizeImageRect,
    normalizePageBounds,
    readGraphBackgroundColor,
    rectsIntersect,
    COPY_IMAGE_MAX_PIXELS,
    COPY_IMAGE_MAX_SIDE,
    clampRenderPixels,
    resolveCopyImagePixels,
    resolveRenderPixels,
    unionImageRects,
    type CopyImageCell,
    type ImageRect,
} from "/@/components/editor/graph/copyImage";

function cell(
    id: string,
    bbox: ImageRect | null = { x: 0, y: 0, width: 10, height: 10 },
    extra: Partial<CopyImageCell> = {}
): CopyImageCell {
    return {
        id,
        getBBox: () => bbox,
        isVisible: () => true,
        ...extra,
    };
}

describe("copy image rect helpers", () => {
    it("校验并归一化页面有效区域", () => {
        expect(normalizePageBounds(1920, 1080)).toEqual({
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
        });
        expect(normalizePageBounds(0, 1080)).toBeNull();
        expect(normalizePageBounds(-1, 100)).toBeNull();
        expect(normalizePageBounds(Number.NaN, 100)).toBeNull();
    });

    it("合并多个矩形并外扩 padding", () => {
        const union = unionImageRects([
            { x: 10, y: 20, width: 100, height: 50 },
            { x: 60, y: 0, width: 80, height: 40 },
            null,
        ]);
        expect(union).toEqual({ x: 10, y: 0, width: 130, height: 70 });
        expect(expandImageRect(union!, 8)).toEqual({
            x: 2,
            y: -8,
            width: 146,
            height: 86,
        });
        expect(unionImageRects([])).toBeNull();
    });

    it("判断矩形相交与裁剪", () => {
        const page = { x: 0, y: 0, width: 100, height: 100 };
        expect(rectsIntersect({ x: 90, y: 90, width: 20, height: 20 }, page)).toBe(true);
        expect(rectsIntersect({ x: 101, y: 0, width: 10, height: 10 }, page)).toBe(false);
        expect(
            intersectImageRects({ x: -8, y: -8, width: 116, height: 116 }, page)
        ).toEqual(page);
        expect(
            intersectImageRects({ x: 200, y: 200, width: 10, height: 10 }, page)
        ).toBeNull();
    });

    it("计算图像范围：外扩 padding 并按需裁剪到页面范围", () => {
        const rects = [{ x: 10, y: 20, width: 100, height: 50 }];
        expect(computeCopyImageArea(rects, { padding: 8 })).toEqual({
            x: 2,
            y: 12,
            width: 116,
            height: 66,
        });
        expect(
            computeCopyImageArea(rects, {
                padding: 20,
                clipTo: { x: 0, y: 0, width: 200, height: 200 },
            })
        ).toEqual({ x: 0, y: 0, width: 130, height: 90 });
    });
});

describe("copy image cell collection", () => {
    it("无选区时只保留与页面有效区域相交的可见组件", () => {
        const cells = [
            cell("inside", { x: 10, y: 10, width: 50, height: 50 }),
            cell("partial", { x: 90, y: 10, width: 50, height: 50 }),
            cell("outside", { x: 200, y: 200, width: 50, height: 50 }),
            cell("hidden", { x: 10, y: 10, width: 50, height: 50 }, { isVisible: () => false }),
        ];
        const result = filterCellsInPage(cells, {
            x: 0,
            y: 0,
            width: 100,
            height: 100,
        });
        expect(result.map((item) => item.id)).toEqual(["inside", "partial"]);
    });

    it("按自定义包围盒过滤（兼容旋转/路由后的可视范围）", () => {
        const cells = [cell("a"), cell("b")];
        const result = filterCellsInPage(
            cells,
            { x: 0, y: 0, width: 10, height: 10 },
            (item) =>
                item.id === "b"
                    ? { x: 50, y: 50, width: 5, height: 5 }
                    : { x: 1, y: 1, width: 2, height: 2 }
        );
        expect(result.map((item) => item.id)).toEqual(["a"]);
    });

    it("选区会带出分组子节点并去重、过滤隐藏节点", () => {
        const grandChild = cell("grand-child");
        const hiddenChild = cell("hidden-child", undefined, {
            isVisible: () => false,
        });
        const child = cell("child", undefined, {
            getChildren: () => [grandChild, hiddenChild],
        });
        const parent = cell("parent", undefined, {
            getChildren: () => [child],
        });
        const selected = [parent, child];
        expect(collectSelectionCells(selected).map((item) => item.id)).toEqual([
            "parent",
            "child",
            "grand-child",
        ]);
    });

    it("隐藏节点不参与选区导出", () => {
        const hiddenParent = cell("parent", undefined, {
            isVisible: () => false,
            getChildren: () => [cell("child")],
        });
        expect(collectSelectionCells([hiddenParent])).toEqual([]);
    });
});

describe("copy image output", () => {
    it("默认按 2 倍输出，超大图像自动限制在安全尺寸内", () => {
        expect(resolveCopyImagePixels({ x: 0, y: 0, width: 100, height: 50 })).toEqual({
            width: 200,
            height: 100,
            ratio: 2,
        });
        const huge = resolveCopyImagePixels({
            x: 0,
            y: 0,
            width: 5000,
            height: 5000,
        });
        expect(huge.width).toBeLessThanOrEqual(8192);
        expect(huge.height).toBeLessThanOrEqual(8192);
        expect(huge.width * huge.height).toBeLessThanOrEqual(16_000_000);
        const tiny = resolveCopyImagePixels({ x: 0, y: 0, width: 1, height: 1 });
        expect(tiny.width).toBe(2);
        expect(tiny.height).toBe(2);
    });

    it("优先读取 Scroller 实际绘制的页面背景色", () => {
        const fakeGraph = {
            options: { background: { color: "#f0f0f0" } },
            getPlugin: () => ({
                options: { background: { color: "#f0f0f0" } },
                scrollerImpl: { options: { background: { color: "#0b1220" } } },
            }),
        } as unknown as Graph;
        expect(readGraphBackgroundColor(fakeGraph)).toBe("#0b1220");
        const fallback = {
            options: { background: { color: "#123456" } },
            getPlugin: () => null,
        } as unknown as Graph;
        expect(readGraphBackgroundColor(fallback)).toBe("#123456");
        const empty = { options: {}, getPlugin: () => null } as unknown as Graph;
        expect(readGraphBackgroundColor(empty)).toBe("#ffffff");
    });
});

describe("copy image plan", () => {
    const page = { x: 0, y: 0, width: 100, height: 100 };
    const createGraph = (selectedIds: string[]) => {
        const cells = [
            cell("a", { x: 0, y: 0, width: 10, height: 10 }),
            cell("b", { x: 20, y: 20, width: 10, height: 10 }),
        ];
        return {
            getSelectedCells: () =>
                cells.filter((item) => selectedIds.includes(item.id)),
            getCells: () => cells,
            findViewByCell: () => null,
        } as unknown as Graph;
    };

    it("有选区时只导出选中组件", () => {
        const plan = createCopyImagePlan(createGraph(["a"]), page);
        expect(plan).not.toBeNull();
        expect(plan!.selectionOnly).toBe(true);
        expect(plan!.cells.map((item) => item.id)).toEqual(["a"]);
        expect(plan!.area).toEqual({ x: -8, y: -8, width: 26, height: 26 });
    });

    it("导出图片忽略选区并裁剪到页面有效范围", () => {
        const plan = createCopyImagePlan(createGraph(["a"]), page, undefined, {
            ignoreSelection: true,
        });
        expect(plan).not.toBeNull();
        expect(plan!.selectionOnly).toBe(false);
        expect(plan!.cells.map((item) => item.id)).toEqual(["a", "b"]);
        expect(plan!.area).toEqual({ x: 0, y: 0, width: 38, height: 38 });
    });
});

describe("export image render pixels", () => {
    const area = { x: 0, y: 0, width: 500, height: 250 };

    it("按倍率计算像素尺寸，默认 2x", () => {
        expect(resolveRenderPixels(area)).toEqual({ width: 1000, height: 500 });
        expect(resolveRenderPixels(area, { scale: 1 })).toEqual({ width: 500, height: 250 });
        expect(resolveRenderPixels(area, { scale: 4 })).toEqual({ width: 2000, height: 1000 });
    });

    it("自定义宽高优先于倍率，非法值回退倍率", () => {
        expect(resolveRenderPixels(area, { width: 800, height: 400, scale: 3 })).toEqual({
            width: 800,
            height: 400,
        });
        expect(resolveRenderPixels(area, { width: 0, height: 400, scale: 1 })).toEqual({
            width: 500,
            height: 250,
        });
        expect(resolveRenderPixels(area, { scale: 0 })).toEqual({ width: 1000, height: 500 });
    });

    it("自定义尺寸超过单边或总像素上限时等比缩小", () => {
        const wide = clampRenderPixels(COPY_IMAGE_MAX_SIDE * 2, 100);
        expect(wide.width).toBe(COPY_IMAGE_MAX_SIDE);
        expect(wide.height).toBe(50);
        const huge = clampRenderPixels(8192, 8192);
        expect(huge.width).toBeLessThanOrEqual(COPY_IMAGE_MAX_SIDE);
        expect(huge.height).toBeLessThanOrEqual(COPY_IMAGE_MAX_SIDE);
        expect(huge.width * huge.height).toBeLessThanOrEqual(COPY_IMAGE_MAX_PIXELS);
        expect(huge.width / huge.height).toBeCloseTo(1, 1);
    });
});
