/**
 * PNG 文本块（iTXt / tEXt）读写：用于把工程数据内嵌进导出的 PNG 图片中，
 * 使图片既能直接查看，也能再次导入还原组件。
 */

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function isPngBytes(bytes: Uint8Array): boolean {
    if (bytes.length < PNG_SIGNATURE.length) return false;
    return PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}

let crcTable: Uint32Array | null = null;

function getCrcTable(): Uint32Array {
    if (crcTable) return crcTable;
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[n] = c >>> 0;
    }
    crcTable = table;
    return table;
}

/** PNG 分块使用的 CRC-32（ISO 3309 / PNG 规范） */
export function crc32(bytes: Uint8Array): number {
    const table = getCrcTable();
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
        crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

export function readUint32(bytes: Uint8Array, offset: number): number {
    return (
        ((bytes[offset] << 24) |
            (bytes[offset + 1] << 16) |
            (bytes[offset + 2] << 8) |
            bytes[offset + 3]) >>>
        0
    );
}

function writeUint32(bytes: Uint8Array, offset: number, value: number): void {
    bytes[offset] = (value >>> 24) & 0xff;
    bytes[offset + 1] = (value >>> 16) & 0xff;
    bytes[offset + 2] = (value >>> 8) & 0xff;
    bytes[offset + 3] = value & 0xff;
}

function asciiBytes(text: string): Uint8Array {
    const result = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i += 1) {
        result[i] = text.charCodeAt(i) & 0xff;
    }
    return result;
}

function latin1Decode(bytes: Uint8Array): string {
    let text = "";
    for (let i = 0; i < bytes.length; i += 1) {
        text += String.fromCharCode(bytes[i]);
    }
    return text;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
    }
    return result;
}

/** 构造 PNG 分块（长度 + 类型 + 数据 + CRC） */
export function buildChunk(type: string, data: Uint8Array): Uint8Array {
    const chunk = new Uint8Array(12 + data.length);
    writeUint32(chunk, 0, data.length);
    const typeBytes = asciiBytes(type);
    chunk.set(typeBytes, 4);
    chunk.set(data, 8);
    const crc = crc32(concatBytes(typeBytes, data));
    writeUint32(chunk, 8 + data.length, crc);
    return chunk;
}

function encodeITxtData(keyword: string, text: string): Uint8Array {
    if (!keyword || keyword.length > 79) {
        throw new Error("PNG text keyword must be 1-79 characters");
    }
    if (keyword.indexOf("\0") >= 0) {
        throw new Error("PNG text keyword must not contain NUL");
    }
    const keywordBytes = asciiBytes(keyword);
    const textBytes = new TextEncoder().encode(text);
    return concatBytes(
        keywordBytes,
        new Uint8Array([
            0, // keyword 结束
            0, // 不压缩
            0, // 压缩方法固定为 0
            0, // 空语言标签结束
            0, // 空翻译关键字结束
        ]),
        textBytes
    );
}

/**
 * 在 IHDR 之后插入一个 iTXt 文本块（UTF-8，不压缩）。
 * 返回新的 PNG 字节，不修改入参。
 */
export function embedPngText(
    png: Uint8Array,
    keyword: string,
    text: string
): Uint8Array {
    if (!isPngBytes(png)) {
        throw new Error("Invalid PNG data");
    }
    if (png.length < 8 + 12 + 13) {
        throw new Error("Invalid PNG data");
    }
    const ihdrLength = readUint32(png, 8);
    const insertAt = 8 + 12 + ihdrLength;
    if (insertAt > png.length) {
        throw new Error("Invalid PNG data");
    }
    const chunk = buildChunk("iTXt", encodeITxtData(keyword, text));
    const result = new Uint8Array(png.length + chunk.length);
    result.set(png.subarray(0, insertAt), 0);
    result.set(chunk, insertAt);
    result.set(png.subarray(insertAt), insertAt + chunk.length);
    return result;
}

function parseITxt(
    data: Uint8Array,
    keyword: string
): string | null {
    const keywordEnd = data.indexOf(0);
    if (keywordEnd <= 0) return null;
    if (latin1Decode(data.subarray(0, keywordEnd)) !== keyword) return null;
    if (keywordEnd + 3 > data.length) return null;
    const compressionFlag = data[keywordEnd + 1];
    let offset = keywordEnd + 3;
    const languageEnd = data.indexOf(0, offset);
    if (languageEnd < 0) return null;
    offset = languageEnd + 1;
    const translatedEnd = data.indexOf(0, offset);
    if (translatedEnd < 0) return null;
    offset = translatedEnd + 1;
    if (compressionFlag !== 0) return null;
    return new TextDecoder("utf-8").decode(data.subarray(offset));
}

function parseTExt(data: Uint8Array, keyword: string): string | null {
    const keywordEnd = data.indexOf(0);
    if (keywordEnd <= 0) return null;
    if (latin1Decode(data.subarray(0, keywordEnd)) !== keyword) return null;
    return latin1Decode(data.subarray(keywordEnd + 1));
}

/** 从 PNG 中读取指定关键字的文本内容（支持 iTXt 与 tEXt），找不到返回 null */
export function extractPngText(png: Uint8Array, keyword: string): string | null {
    if (!isPngBytes(png)) return null;
    let offset = 8;
    while (offset + 12 <= png.length) {
        const length = readUint32(png, offset);
        const type = latin1Decode(png.subarray(offset + 4, offset + 8));
        const dataStart = offset + 8;
        const dataEnd = dataStart + length;
        if (dataEnd + 4 > png.length) return null;
        if (type === "iTXt") {
            const text = parseITxt(png.subarray(dataStart, dataEnd), keyword);
            if (text !== null) return text;
        } else if (type === "tEXt") {
            const text = parseTExt(png.subarray(dataStart, dataEnd), keyword);
            if (text !== null) return text;
        }
        if (type === "IEND") break;
        offset = dataEnd + 4;
    }
    return null;
}
