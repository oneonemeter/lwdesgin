import { describe, expect, it } from "vitest";
import { defaultConfig, type AppConfig } from "/@/options/appOptions";
import {
    crc32,
    embedPngText,
    extractPngText,
    isPngBytes,
} from "/@/utils/pngText";
import {
    PROJECT_IMAGE_KEYWORD,
    embedProjectInPng,
    extractProjectFromPng,
} from "/@/utils/imageProject";
import {
    LWD_TEXT_PREFIX,
    parseProjectFile,
    projectImageFileName,
    serializeProjectFile,
} from "/@/utils/projectFile";

/** 1x1 透明 PNG，用于验证文本块读写不破坏原图 */
const PNG_1X1_BASE64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function pngBytes(): Uint8Array {
    return new Uint8Array(Buffer.from(PNG_1X1_BASE64, "base64"));
}

function sampleConfig(): AppConfig {
    const config = defaultConfig();
    config.title = "测试图片工程";
    config.resolution = { type: 0, width: 800, height: 600 };
    config.pages[0].pageData = {
        cells: [
            {
                id: "node-1",
                shape: "shape-rect",
                x: 10,
                y: 20,
                width: 100,
                height: 40,
                data: { values: { text: "你好" } },
            },
        ],
    };
    return config;
}

describe("png text chunks", () => {
    it("crc32 与标准校验值一致", () => {
        expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
        expect(crc32(new Uint8Array())).toBe(0);
    });

    it("写入 iTXt 文本块后可读回且原图保持不变", () => {
        const original = pngBytes();
        expect(isPngBytes(original)).toBe(true);
        const keyword = "lwdesgin";
        const text = JSON.stringify({ title: "中文工程", items: [1, 2, 3] });
        const embedded = embedPngText(original, keyword, text);
        expect(isPngBytes(embedded)).toBe(true);
        expect(embedded.length).toBeGreaterThan(original.length);
        // 原图在头部之后的内容原样保留
        const insertAt = 8 + 12 + 13;
        expect(Array.from(embedded.subarray(0, insertAt))).toEqual(
            Array.from(original.subarray(0, insertAt))
        );
        const tail = embedded.subarray(
            embedded.length - (original.length - insertAt)
        );
        expect(Array.from(tail)).toEqual(
            Array.from(original.subarray(insertAt))
        );
        // 插入的块类型为 iTXt
        expect(String.fromCharCode(...embedded.subarray(37, 41))).toBe("iTXt");
        expect(extractPngText(embedded, keyword)).toBe(text);
        expect(extractPngText(original, keyword)).toBeNull();
    });

    it("支持多个不同关键字的文本块", () => {
        const first = embedPngText(pngBytes(), "first", "one");
        const second = embedPngText(first, "second", "二");
        expect(extractPngText(second, "first")).toBe("one");
        expect(extractPngText(second, "second")).toBe("二");
        expect(extractPngText(second, "missing")).toBeNull();
    });

    it("非 PNG 数据或非法关键字会报错/返回空", () => {
        expect(isPngBytes(new Uint8Array([1, 2, 3, 4]))).toBe(false);
        expect(extractPngText(new Uint8Array([1, 2, 3, 4]), "lwdesgin")).toBeNull();
        expect(() => embedPngText(new Uint8Array([1, 2, 3]), "lwdesgin", "x")).toThrow();
        expect(() => embedPngText(pngBytes(), "", "x")).toThrow();
        expect(() => embedPngText(pngBytes(), "a".repeat(80), "x")).toThrow();
    });
});

describe("image project embedding", () => {
    it("工程数据以压缩 LWD 容器写入 PNG 后可完整还原", async () => {
        const config = sampleConfig();
        const embedded = await embedProjectInPng(pngBytes(), config);
        const text = extractProjectFromPng(embedded);
        expect(text).toBeTruthy();
        expect(text!.startsWith(LWD_TEXT_PREFIX)).toBe(true);
        expect(text!.length).toBeLessThan(serializeProjectFile(config).length);
        const result = await parseProjectFile(text!);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.config.title).toBe("测试图片工程");
        expect(result.config.pages[0].pageData?.cells[0].id).toBe("node-1");
    });

    it("兼容旧版明文 JSON 内嵌的图片，无标识文本仍被拒绝", async () => {
        const config = sampleConfig();
        const legacy = embedPngText(
            pngBytes(),
            PROJECT_IMAGE_KEYWORD,
            serializeProjectFile(config)
        );
        const legacyResult = await parseProjectFile(
            extractProjectFromPng(legacy)!
        );
        expect(legacyResult.ok).toBe(true);

        const forged = embedPngText(
            pngBytes(),
            PROJECT_IMAGE_KEYWORD,
            JSON.stringify({ pages: [{ pageData: { cells: [] } }] })
        );
        expect(await parseProjectFile(extractProjectFromPng(forged)!)).toEqual({
            ok: false,
            error: "project.error.format",
        });
    });

    it("普通 PNG 不含工程数据", () => {
        expect(extractProjectFromPng(pngBytes())).toBeNull();
    });

    it("导出图片文件名沿用工程标题并改为 png 后缀", () => {
        expect(projectImageFileName("智慧供热监控大屏")).toBe(
            "智慧供热监控大屏.png"
        );
        expect(projectImageFileName('a/b:c*?"<>|d')).toBe("a-b-c-d.png");
        expect(projectImageFileName("   ")).toBe("lwdesgin.png");
        expect(projectImageFileName("大屏.png")).toBe("大屏.png");
        expect(projectImageFileName("大屏.PNG")).toBe("大屏.png");
        expect(projectImageFileName(".png")).toBe("lwdesgin.png");
    });
});
