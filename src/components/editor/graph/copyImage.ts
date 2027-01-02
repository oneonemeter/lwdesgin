import type { Cell, Graph } from "@antv/x6";
import { optimizePngPixels } from "/@/utils/pngOptimize";

/** 复制图像时在内容外保留的空白（画布坐标 px） */
export const COPY_IMAGE_PADDING = 8;
/** 页面没有配置背景色时的图像底色 */
export const COPY_IMAGE_DEFAULT_BACKGROUND = "#ffffff";
/** 复制图像默认按 2 倍像素输出，保证粘贴到文档/聊天中清晰 */
export const COPY_IMAGE_DEFAULT_SCALE = 2;
/** 导出图像允许的最大单边像素与总像素数（浏览器 canvas 限制内） */
export const COPY_IMAGE_MAX_SIDE = 8192;
export const COPY_IMAGE_MAX_PIXELS = 16_000_000;

export interface ImageRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface CopyImageCell {
    id: string;
    isVisible?: () => boolean;
    getBBox?: () => ImageRect | null | undefined;
    getChildren?: () => CopyImageCell[] | null | undefined;
}

export interface CopyImagePlan {
    cells: Cell[];
    area: ImageRect;
    selectionOnly: boolean;
    backgroundColor: string;
}

export interface CopyImageAreaOptions {
    padding?: number;
    /** 为 true 时把图像范围裁剪到页面有效区域 */
    clipTo?: ImageRect | null;
}

export type CopyImageResult = "copied" | "downloaded";

export function normalizeImageRect(
    rect?: Partial<ImageRect> | null
): ImageRect | null {
    if (!rect) return null;
    const x = Number(rect.x);
    const y = Number(rect.y);
    const width = Number(rect.width);
    const height = Number(rect.height);
    if (![x, y, width, height].every(Number.isFinite)) return null;
    if (width < 0 || height < 0) return null;
    return { x, y, width, height };
}

export function rectsIntersect(a: ImageRect, b: ImageRect): boolean {
    return (
        a.x <= b.x + b.width &&
        a.x + a.width >= b.x &&
        a.y <= b.y + b.height &&
        a.y + a.height >= b.y
    );
}

export function unionImageRects(
    rects: (ImageRect | null | undefined)[]
): ImageRect | null {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const raw of rects) {
        const rect = normalizeImageRect(raw);
        if (!rect) continue;
        left = Math.min(left, rect.x);
        top = Math.min(top, rect.y);
        right = Math.max(right, rect.x + rect.width);
        bottom = Math.max(bottom, rect.y + rect.height);
    }
    if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
    return {
        x: left,
        y: top,
        width: right - left,
        height: bottom - top,
    };
}

export function expandImageRect(rect: ImageRect, padding: number): ImageRect {
    const pad = Number.isFinite(padding) ? Math.max(0, padding) : 0;
    return {
        x: rect.x - pad,
        y: rect.y - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
    };
}

export function intersectImageRects(
    a: ImageRect,
    b: ImageRect
): ImageRect | null {
    const left = Math.max(a.x, b.x);
    const top = Math.max(a.y, b.y);
    const right = Math.min(a.x + a.width, b.x + b.width);
    const bottom = Math.min(a.y + a.height, b.y + b.height);
    if (right <= left || bottom <= top) return null;
    return {
        x: left,
        y: top,
        width: right - left,
        height: bottom - top,
    };
}

/** 内容包围盒外扩 padding，必要时裁剪到页面有效范围 */
export function computeCopyImageArea(
    rects: (ImageRect | null | undefined)[],
    options: CopyImageAreaOptions = {}
): ImageRect | null {
    const union = unionImageRects(rects);
    if (!union) return null;
    const expanded = expandImageRect(union, options.padding ?? COPY_IMAGE_PADDING);
    const clip = normalizeImageRect(options.clipTo);
    if (!clip) return expanded;
    return intersectImageRects(expanded, clip) ?? expanded;
}

const cellVisible = (cell: CopyImageCell): boolean =>
    cell.isVisible ? cell.isVisible() : true;

/** 选中节点/分组时连同其后代节点一起导出，避免分组只导出透明外框 */
export function collectSelectionCells<T extends CopyImageCell>(
    selected: T[]
): T[] {
    const result: T[] = [];
    const seen = new Set<string>();
    const visit = (cell: T) => {
        if (!cell || seen.has(cell.id)) return;
        seen.add(cell.id);
        if (!cellVisible(cell)) return;
        result.push(cell);
        cell.getChildren?.()?.forEach((child) => visit(child as T));
    };
    selected.forEach(visit);
    return result;
}

/** 无选区时仅保留与页面有效区域相交（且可见）的组件 */
export function filterCellsInPage<T extends CopyImageCell>(
    cells: T[],
    pageBounds: ImageRect,
    getBBox?: (cell: T) => ImageRect | null | undefined
): T[] {
    const page = normalizeImageRect(pageBounds);
    if (!page) return cells.filter(cellVisible);
    return cells.filter((cell) => {
        if (!cellVisible(cell)) return false;
        const raw = getBBox ? getBBox(cell) : cell.getBBox?.();
        const bbox = normalizeImageRect(raw);
        if (!bbox) return true;
        return rectsIntersect(bbox, page);
    });
}

export function normalizePageBounds(
    width: number,
    height: number
): ImageRect | null {
    if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
    if (width <= 0 || height <= 0) return null;
    return { x: 0, y: 0, width, height };
}

/** 导出画布像素尺寸：默认 2x，超大页面自动降倍避免超过浏览器 canvas 限制 */
export function resolveCopyImagePixels(
    area: ImageRect,
    preferredRatio: number = COPY_IMAGE_DEFAULT_SCALE
): { width: number; height: number; ratio: number } {
    const baseWidth = Math.max(1, Math.abs(area.width));
    const baseHeight = Math.max(1, Math.abs(area.height));
    let ratio = Math.max(0.1, preferredRatio);
    ratio = Math.min(
        ratio,
        COPY_IMAGE_MAX_SIDE / baseWidth,
        COPY_IMAGE_MAX_SIDE / baseHeight,
        Math.sqrt(COPY_IMAGE_MAX_PIXELS / (baseWidth * baseHeight))
    );
    ratio = Math.max(0.01, ratio);
    return {
        width: Math.max(1, Math.round(baseWidth * ratio)),
        height: Math.max(1, Math.round(baseHeight * ratio)),
        ratio,
    };
}

export interface CopyImageRenderOptions {
    /** 输出倍率（相对于画布坐标），默认 2x */
    scale?: number;
    /** 自定义输出像素尺寸；宽高同时有效时优先于 scale，超出限制会自动等比缩小 */
    width?: number;
    height?: number;
    /** 为 true 时不填充画布背景色，导出透明背景 PNG */
    transparent?: boolean;
}

/** 限制自定义像素尺寸在 canvas 可承受范围内（保持宽高比等比缩小） */
export function clampRenderPixels(
    width: number,
    height: number
): { width: number; height: number } {
    let w = Math.max(1, Math.round(width));
    let h = Math.max(1, Math.round(height));
    const sideRatio = Math.min(1, COPY_IMAGE_MAX_SIDE / Math.max(w, h));
    const pixelRatio = Math.min(
        1,
        Math.sqrt(COPY_IMAGE_MAX_PIXELS / (w * h))
    );
    const ratio = Math.min(sideRatio, pixelRatio);
    if (ratio < 1) {
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));
    }
    return { width: w, height: h };
}

/** 解析导出渲染像素尺寸：优先使用合法的自定义宽高，否则按倍率计算 */
export function resolveRenderPixels(
    area: ImageRect,
    options: CopyImageRenderOptions = {}
): { width: number; height: number } {
    const width = Number(options.width);
    const height = Number(options.height);
    if (
        Number.isFinite(width) &&
        Number.isFinite(height) &&
        width >= 1 &&
        height >= 1
    ) {
        return clampRenderPixels(width, height);
    }
    const scale =
        Number.isFinite(Number(options.scale)) && Number(options.scale) > 0
            ? Number(options.scale)
            : COPY_IMAGE_DEFAULT_SCALE;
    const { width: w, height: h } = resolveCopyImagePixels(area, scale);
    return { width: w, height: h };
}

/** 读取当前设计画布实际绘制的页面背景色（无背景时用白色） */
export function readGraphBackgroundColor(graph: Graph): string {
    const looseGraph = graph as unknown as {
        options?: { background?: { color?: string } };
        getPlugin?: (name: string) =>
            | { options?: { background?: { color?: string } } }
            | null
            | undefined;
    };
    let scrollerBackground: { color?: string } | undefined;
    let implBackground: { color?: string } | undefined;
    try {
        const scroller = looseGraph.getPlugin?.("scroller") as
            | {
                  options?: { background?: { color?: string } };
                  scrollerImpl?: {
                      options?: { background?: { color?: string } };
                  };
              }
            | null
            | undefined;
        scrollerBackground = scroller?.options?.background;
        // Scroller 插件实际绘制时使用的是内部 scrollerImpl 上的 options
        implBackground = scroller?.scrollerImpl?.options?.background;
    } catch {
        scrollerBackground = undefined;
        implBackground = undefined;
    }
    const candidates = [
        implBackground?.color,
        scrollerBackground?.color,
        looseGraph.options?.background?.color,
    ];
    for (const color of candidates) {
        if (typeof color === "string" && color.trim()) return color.trim();
    }
    return COPY_IMAGE_DEFAULT_BACKGROUND;
}

function getCellViewBBox(graph: Graph, cell: Cell): ImageRect | null {
    try {
        const view = graph.findViewByCell(cell) as unknown as {
            getBBox?: (options?: {
                useCellGeometry?: boolean;
            }) => ImageRect | null | undefined;
        } | null;
        const viewBBox = normalizeImageRect(
            view?.getBBox?.({ useCellGeometry: false })
        );
        if (viewBBox) return viewBBox;
    } catch {
        // 视图未挂载或读取失败时退回模型包围盒
    }
    return normalizeImageRect(cell.getBBox());
}

export interface CreateCopyImagePlanOptions {
    /** 为 true 时忽略当前选区，始终导出页面有效范围内全部组件（用于导出图片） */
    ignoreSelection?: boolean;
}

/**
 * 生成复制图像计划：
 * - 有选区（单选/多选/框选）时只导出选中的组件（含分组子节点）
 * - 无选区时导出页面有效范围内全部可见组件
 */
export function createCopyImagePlan(
    graph: Graph,
    pageBounds?: ImageRect | null,
    backgroundColor?: string,
    options: CreateCopyImagePlanOptions = {}
): CopyImagePlan | null {
    const selected = options.ignoreSelection
        ? []
        : ((graph.getSelectedCells?.() ?? []) as Cell[]);
    const selectionOnly = selected.length > 0;
    const page = normalizeImageRect(pageBounds);
    let cells: Cell[];

    if (selectionOnly) {
        cells = collectSelectionCells(
            selected as unknown as CopyImageCell[]
        ) as unknown as Cell[];
    } else {
        const allCells = (graph.getCells?.() ?? []) as unknown as CopyImageCell[];
        const usable = page
            ? filterCellsInPage(allCells, page, (cell) =>
                  getCellViewBBox(graph, cell as unknown as Cell)
              )
            : allCells.filter(cellVisible);
        cells = usable as unknown as Cell[];
    }

    if (!cells.length) return null;
    const rects = cells
        .map((cell) => getCellViewBBox(graph, cell))
        .filter((rect): rect is ImageRect => Boolean(rect));
    if (!rects.length) return null;

    const area = computeCopyImageArea(rects, {
        padding: COPY_IMAGE_PADDING,
        // 无选区复制整页时裁掉页面外的部分；选区可以自由延伸到页面外
        clipTo: selectionOnly ? null : page,
    });
    if (!area) return null;

    return {
        cells,
        area,
        selectionOnly,
        backgroundColor:
            (typeof backgroundColor === "string" && backgroundColor.trim()) ||
            readGraphBackgroundColor(graph),
    };
}

const XHTML_NAMESPACE = "http://www.w3.org/1999/xhtml";

/**
 * 处理 X6 克隆出的 SVG：
 * - foreignObject 内的 canvas（ECharts 等）转成图片，否则导出后图表为空白
 * - 去除端口、选中边端点手柄/折点工具等编辑态 UI
 * - 去掉不在导出范围内的单元格
 */
export function sanitizeExportSvg(
    svg: SVGSVGElement,
    targetIds: Set<string>,
    rawSvg?: SVGSVGElement | null
): void {
    const rawCanvases = rawSvg
        ? (Array.from(rawSvg.querySelectorAll("canvas")) as HTMLCanvasElement[])
        : [];
    const clonedCanvases = Array.from(svg.querySelectorAll("canvas"));
    clonedCanvases.forEach((canvas, index) => {
        const ownerCell = canvas.closest?.("[data-cell-id]");
        const ownerId = ownerCell?.getAttribute("data-cell-id");
        if (ownerId && !targetIds.has(ownerId)) return;
        const liveCanvas = rawCanvases[index];
        if (!liveCanvas) return;
        let dataUrl: string;
        try {
            dataUrl = liveCanvas.toDataURL("image/png");
        } catch {
            return;
        }
        if (!dataUrl) return;
        const doc = svg.ownerDocument || document;
        const img = doc.createElementNS(XHTML_NAMESPACE, "img");
        Array.from(canvas.attributes).forEach((attr) => {
            img.setAttribute(attr.name, attr.value);
        });
        img.setAttribute("src", dataUrl);
        canvas.replaceWith(img);
    });

    // 工具与端口：工具节点同样带 data-cell-id，必须先于单元格过滤移除
    svg.querySelectorAll(
        "[data-tool-name], .x6-port, .x6-cell-tool, .x6-widget-selection, .x6-widget-selection-rubberband, .x6-highlight"
    ).forEach((element) => element.remove());

    svg.querySelectorAll("[data-cell-id]").forEach((element) => {
        const id = element.getAttribute("data-cell-id");
        if (!id || !targetIds.has(id)) element.remove();
    });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Failed to load exported SVG"));
        img.src = src;
    });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
        try {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error("Failed to encode PNG image"));
            }, "image/png");
        } catch (error) {
            reject(error);
        }
    });
}

function exportPlanSvg(
    graph: Graph,
    plan: CopyImagePlan,
    width: number,
    height: number
): Promise<string> {
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (fn: () => void) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            fn();
        };
        const timer = window.setTimeout(() => {
            finish(() => reject(new Error("Export image timed out")));
        }, 30000);
        const targetIds = new Set(plan.cells.map((cell) => cell.id));
        const rawSvg = (
            graph as unknown as { view?: { svg?: SVGSVGElement } }
        ).view?.svg;
        try {
            graph.toSVG(
                (svg) => {
                    finish(() => resolve(String(svg)));
                },
                {
                    viewBox: plan.area,
                    preserveDimensions: { width, height },
                    copyStyles: true,
                    serializeImages: true,
                    beforeSerialize: (clonedSvg) => {
                        sanitizeExportSvg(
                            clonedSvg as unknown as SVGSVGElement,
                            targetIds,
                            rawSvg ?? null
                        );
                    },
                }
            );
        } catch (error) {
            finish(() => reject(error));
        }
    });
}

export async function renderCopyImageBlob(
    graph: Graph,
    plan: CopyImagePlan,
    options: CopyImageRenderOptions = {}
): Promise<Blob> {
    const { width, height } = resolveRenderPixels(plan.area, options);
    const svg = await exportPlanSvg(graph, plan, width, height);
    // 必须使用 data URI：blob URL 的 SVG（含 foreignObject）会污染 canvas，无法 toBlob
    const img = await loadHtmlImage(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    );
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D context is not available");
    if (!options.transparent) {
        context.fillStyle = plan.backgroundColor;
        context.fillRect(0, 0, width, height);
    }
    context.drawImage(img, 0, 0, width, height);
    const blob = await canvasToPngBlob(canvas);
    // 无损重压缩 PNG 像素数据，减小复制/导出体积；失败时回退原始结果
    try {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const optimized = await optimizePngPixels(bytes);
        if (optimized === bytes) return blob;
        return new Blob([optimized.buffer as ArrayBuffer], {
            type: "image/png",
        });
    } catch (error) {
        console.warn("PNG compression skipped:", error);
        return blob;
    }
}

export function downloadBlob(blob: Blob, fileName = "lwdesgin.png"): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function canWriteClipboardImage(): boolean {
    return (
        typeof navigator !== "undefined" &&
        !!navigator.clipboard?.write &&
        typeof ClipboardItem !== "undefined"
    );
}

/**
 * 复制图像到剪贴板：在点击事件同步阶段就调用 clipboard.write（传入 Promise<Blob>），
 * 避免生成 SVG/PNG 耗时后丢失用户手势导致浏览器拒绝写入。
 * 剪贴板不可用或写入失败时自动改为下载 PNG。
 */
export function copyGraphImage(
    graph: Graph,
    plan: CopyImagePlan
): Promise<CopyImageResult> {
    const blobPromise = renderCopyImageBlob(graph, plan);
    if (canWriteClipboardImage()) {
        try {
            const item = new ClipboardItem({
                "image/png": blobPromise,
            });
            return navigator.clipboard.write([item]).then(
                () => "copied" as const,
                async () => {
                    const blob = await blobPromise;
                    downloadBlob(blob);
                    return "downloaded" as const;
                }
            );
        } catch {
            // 继续走下载兜底
        }
    }
    return blobPromise.then((blob) => {
        downloadBlob(blob);
        return "downloaded" as const;
    });
}
