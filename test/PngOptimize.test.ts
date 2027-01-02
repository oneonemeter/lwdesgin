import { deflateSync, inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildChunk, readUint32 } from "/@/utils/pngText";
import { optimizePngPixels } from "/@/utils/pngOptimize";

const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** 1x1 透明 PNG */
const PNG_1X1_BASE64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/** 生成 RGBA 像素（左上角色块渐变 + 斜纹） */
function makePixels(width: number, height: number): Uint8Array {
    const pixels = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = (y * width + x) * 4;
            pixels[i] = (x * 4 + 40) & 0xff;
            pixels[i + 1] = (y * 4 + 20) & 0xff;
            pixels[i + 2] = ((x + y) * 2) & 0xff;
            pixels[i + 3] = 255;
        }
    }
    return pixels;
}

/** 构造使用指定滤波类型、zlib 级别较低的 PNG */
function buildPng(
    width: number,
    height: number,
    pixels: Uint8Array,
    filter: number,
    level: number
): Uint8Array {
    const bpp = 4;
    const stride = width * bpp + 1;
    const raw = new Uint8Array(stride * height);
    for (let y = 0; y < height; y += 1) {
        raw[y * stride] = filter;
        const line = y * stride + 1;
        const prev = line - stride;
        for (let x = 0; x < width * bpp; x += 1) {
            const cur = pixels[y * width * bpp + x];
            let pred = 0;
            if (filter === 1) pred = x >= bpp ? pixels[y * width * bpp + x - bpp] : 0;
            else if (filter === 2) pred = y > 0 ? pixels[(y - 1) * width * bpp + x] : 0;
            else if (filter === 4) {
                const a = x >= bpp ? pixels[y * width * bpp + x - bpp] : 0;
                const b = y > 0 ? pixels[(y - 1) * width * bpp + x] : 0;
                const c = x >= bpp && y > 0 ? pixels[(y - 1) * width * bpp + x - bpp] : 0;
                const p = a + b - c;
                const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
                pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
            } else if (filter === 3) {
                const a = x >= bpp ? pixels[y * width * bpp + x - bpp] : 0;
                const b = y > 0 ? pixels[(y - 1) * width * bpp + x] : 0;
                pred = (a + b) >> 1;
            }
            raw[line + x] = (cur - pred) & 0xff;
        }
    }
    const ihdr = new Uint8Array(13);
    const view = new DataView(ihdr.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    const idat = new Uint8Array(deflateSync(raw, { level }));
    const chunks = [
        PNG_SIGNATURE,
        buildChunk("IHDR", ihdr),
        buildChunk("IDAT", idat),
        buildChunk("IEND", new Uint8Array()),
    ];
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const png = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        png.set(chunk, offset);
        offset += chunk.length;
    }
    return png;
}

/** 读取经过优化的 PNG 像素（输出应全部为 None 滤波） */
function decodeOptimized(png: Uint8Array): {
    width: number;
    height: number;
    filters: number[];
    pixels: Uint8Array;
} {
    let offset = 8;
    let width = 0;
    let height = 0;
    const idat: Uint8Array[] = [];
    while (offset + 12 <= png.length) {
        const length = readUint32(png, offset);
        const type = String.fromCharCode(
            png[offset + 4],
            png[offset + 5],
            png[offset + 6],
            png[offset + 7]
        );
        const data = png.subarray(offset + 8, offset + 8 + length);
        if (type === "IHDR") {
            width = readUint32(data, 0);
            height = readUint32(data, 4);
        } else if (type === "IDAT") {
            idat.push(data);
        } else if (type === "IEND") {
            break;
        }
        offset += 12 + length;
    }
    const merged = new Uint8Array(idat.reduce((sum, chunk) => sum + chunk.length, 0));
    let p = 0;
    for (const chunk of idat) {
        merged.set(chunk, p);
        p += chunk.length;
    }
    const raw = new Uint8Array(inflateSync(merged));
    const stride = width * 4 + 1;
    const filters: number[] = [];
    const pixels = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y += 1) {
        filters.push(raw[y * stride]);
        pixels.set(raw.subarray(y * stride + 1, y * stride + stride), y * width * 4);
    }
    return { width, height, filters, pixels };
}

describe("optimizePngPixels", () => {
    it("各滤波类型的 PNG 优化后像素完全一致且体积更小", async () => {
        const width = 160;
        const height = 120;
        const pixels = makePixels(width, height);
        for (const filter of [0, 1, 2, 3, 4]) {
            const input = buildPng(width, height, pixels, filter, 0);
            const optimized = await optimizePngPixels(input);
            expect(optimized).not.toBe(input);
            expect(optimized.length).toBeLessThan(input.length);
            const decoded = decodeOptimized(optimized);
            expect(decoded.width).toBe(width);
            expect(decoded.height).toBe(height);
            expect(decoded.filters.every((value) => value === 0)).toBe(true);
            expect(Array.from(decoded.pixels)).toEqual(Array.from(pixels));
        }
    });

    it("重压不划算时原样返回，不破坏原数据", async () => {
        const onePixel = new Uint8Array(Buffer.from(PNG_1X1_BASE64, "base64"));
        expect(await optimizePngPixels(onePixel)).toBe(onePixel);
        const notPng = new Uint8Array([1, 2, 3, 4, 5]);
        expect(await optimizePngPixels(notPng)).toBe(notPng);
    });

    it("已有 iTXt 等分块在重组后保留", async () => {
        const { embedPngText, extractPngText } = await import("/@/utils/pngText");
        const pixels = makePixels(64, 64);
        const withText = embedPngText(
            buildPng(64, 64, pixels, 2, 0),
            "lwdesgin",
            "marker-text"
        );
        const optimized = await optimizePngPixels(withText);
        expect(optimized.length).toBeLessThan(withText.length);
        expect(extractPngText(optimized, "lwdesgin")).toBe("marker-text");
        expect(Array.from(decodeOptimized(optimized).pixels)).toEqual(
            Array.from(pixels)
        );
    });
});
