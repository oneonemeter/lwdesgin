/**
 * 通用字节压缩与 Base64 工具：基于 Web Streams 的 CompressionStream / DecompressionStream，
 * 浏览器与 Node（测试环境）均可使用。
 */

async function collectStream(
    readable: ReadableStream<Uint8Array>
): Promise<Uint8Array> {
    const reader = readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.length > 0) {
            chunks.push(value);
            total += value.length;
        }
    }
    const result = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
    }
    return result;
}

/**
 * 通过压缩/解压流转换字节。读取与写入必须并发进行，
 * 否则大输入时写入端会被背压阻塞导致死锁。
 */
async function pipeThroughTransform(
    data: Uint8Array,
    stream: CompressionStream | DecompressionStream
): Promise<Uint8Array> {
    const readPromise = collectStream(stream.readable);
    const writePromise = (async () => {
        const writer = stream.writable.getWriter();
        await writer.write(data as unknown as BufferSource);
        await writer.close();
    })();
    const [, result] = await Promise.all([writePromise, readPromise]);
    return result;
}

/** gzip 压缩（.lwd 工程文件容器使用） */
export function gzipBytes(data: Uint8Array): Promise<Uint8Array> {
    return pipeThroughTransform(data, new CompressionStream("gzip"));
}

/** gzip 解压 */
export function gunzipBytes(data: Uint8Array): Promise<Uint8Array> {
    return pipeThroughTransform(data, new DecompressionStream("gzip"));
}

/** zlib 格式压缩（PNG IDAT 使用） */
export function deflateZlibBytes(data: Uint8Array): Promise<Uint8Array> {
    return pipeThroughTransform(data, new CompressionStream("deflate"));
}

/** zlib 格式解压 */
export function inflateZlibBytes(data: Uint8Array): Promise<Uint8Array> {
    return pipeThroughTransform(data, new DecompressionStream("deflate"));
}

/** 字节转 Base64（分块处理，避免大数组参数溢出） */
export function bytesToBase64(bytes: Uint8Array): string {
    const CHUNK = 0x8000;
    let binary = "";
    for (let i = 0; i < bytes.length; i += CHUNK) {
        const slice = bytes.subarray(i, i + CHUNK);
        binary += String.fromCharCode.apply(
            null,
            slice as unknown as number[]
        );
    }
    return btoa(binary);
}

/** Base64 转字节，格式非法时抛出异常 */
export function base64ToBytes(text: string): Uint8Array {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}
