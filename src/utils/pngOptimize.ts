/**
 * PNG 无损重压缩：把 canvas 导出的 PNG 解码后以固定 None 滤波 + zlib 重新压缩 IDAT。
 *
 * 浏览器 canvas.toBlob("image/png") 的输出滤波与压缩策略较保守：
 * 示例大屏 3792×2116 的 PNG，IDAT 约 853KB（Up 滤波），
 * 改为 None 滤波后重新 deflate 可降到约 475KB，像素内容完全一致。
 */
import { deflateZlibBytes, inflateZlibBytes } from "./compress";
import { buildChunk, isPngBytes, readUint32 } from "./pngText";

interface PngChunk {
    type: string;
    data: Uint8Array;
}

function chunkType(bytes: Uint8Array, offset: number): string {
    return String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3]
    );
}

function paethPredictor(a: number, b: number, c: number): number {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
}

function bytesPerPixel(colorType: number): number {
    switch (colorType) {
        case 0:
            return 1;
        case 2:
            return 3;
        case 4:
            return 2;
        case 6:
            return 4;
        default:
            return 0;
    }
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
    let total = 0;
    for (const part of parts) total += part.length;
    const result = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) {
        result.set(part, offset);
        offset += part.length;
    }
    return result;
}

/**
 * 原地反向滤波并把每一行的滤波类型改为 None(0)。
 * 返回 false 表示数据不合法，应放弃优化。
 */
function unfilterToNone(
    raw: Uint8Array,
    width: number,
    height: number,
    bpp: number
): boolean {
    const stride = width * bpp + 1;
    const rowBytes = width * bpp;
    for (let y = 0; y < height; y += 1) {
        const rowStart = y * stride;
        const filter = raw[rowStart];
        if (filter === 0) continue;
        const line = rowStart + 1;
        const prev = line - stride;
        if (filter === 1) {
            for (let x = bpp; x < rowBytes; x += 1) {
                raw[line + x] = (raw[line + x] + raw[line + x - bpp]) & 0xff;
            }
        } else if (filter === 2) {
            if (y > 0) {
                for (let x = 0; x < rowBytes; x += 1) {
                    raw[line + x] = (raw[line + x] + raw[prev + x]) & 0xff;
                }
            }
        } else if (filter === 3) {
            for (let x = 0; x < rowBytes; x += 1) {
                const a = x >= bpp ? raw[line + x - bpp] : 0;
                const b = y > 0 ? raw[prev + x] : 0;
                raw[line + x] = (raw[line + x] + ((a + b) >> 1)) & 0xff;
            }
        } else if (filter === 4) {
            for (let x = 0; x < rowBytes; x += 1) {
                const a = x >= bpp ? raw[line + x - bpp] : 0;
                const b = y > 0 ? raw[prev + x] : 0;
                const c = x >= bpp && y > 0 ? raw[prev + x - bpp] : 0;
                raw[line + x] =
                    (raw[line + x] + paethPredictor(a, b, c)) & 0xff;
            }
        } else {
            return false;
        }
        raw[rowStart] = 0;
    }
    return true;
}

/**
 * 无损优化 PNG 像素数据。任何不支持的格式或异常都原样返回入参；
 * 仅在重压后更小时才返回新数据。
 */
export async function optimizePngPixels(png: Uint8Array): Promise<Uint8Array> {
    if (!isPngBytes(png) || png.length < 8 + 12 + 13) return png;
    const chunks: PngChunk[] = [];
    let offset = 8;
    while (offset + 12 <= png.length) {
        const length = readUint32(png, offset);
        const dataStart = offset + 8;
        const dataEnd = dataStart + length;
        if (dataEnd + 4 > png.length) return png;
        const type = chunkType(png, offset + 4);
        chunks.push({ type, data: png.subarray(dataStart, dataEnd) });
        offset = dataEnd + 4;
        if (type === "IEND") break;
    }
    if (!chunks.some((chunk) => chunk.type === "IEND")) return png;
    const ihdr = chunks.find((chunk) => chunk.type === "IHDR")?.data;
    if (!ihdr || ihdr.length < 13) return png;

    const width = readUint32(ihdr, 0);
    const height = readUint32(ihdr, 4);
    const bitDepth = ihdr[8];
    const colorType = ihdr[9];
    const interlace = ihdr[12];
    const bpp = bytesPerPixel(colorType);
    if (bitDepth !== 8 || interlace !== 0 || !bpp || !width || !height) {
        return png;
    }

    const idatChunks = chunks.filter((chunk) => chunk.type === "IDAT");
    if (idatChunks.length === 0) return png;
    const oldIdatSize = idatChunks.reduce(
        (sum, chunk) => sum + chunk.data.length,
        0
    );
    const stride = width * bpp + 1;
    const expectedSize = stride * height;
    if (!Number.isSafeInteger(expectedSize)) return png;

    let raw: Uint8Array;
    try {
        raw = await inflateZlibBytes(concatBytes(idatChunks.map((c) => c.data)));
    } catch {
        return png;
    }
    if (raw.length !== expectedSize) return png;
    if (!unfilterToNone(raw, width, height, bpp)) return png;

    let compressed: Uint8Array;
    try {
        compressed = await deflateZlibBytes(raw);
    } catch {
        return png;
    }
    if (compressed.length >= oldIdatSize) return png;

    const parts: Uint8Array[] = [png.subarray(0, 8)];
    let inserted = false;
    for (const chunk of chunks) {
        if (chunk.type === "IDAT") {
            if (!inserted) {
                parts.push(buildChunk("IDAT", compressed));
                inserted = true;
            }
            continue;
        }
        parts.push(buildChunk(chunk.type, chunk.data));
    }
    return concatBytes(parts);
}
