import type { Graph } from "@antv/x6";
import type { AppConfig } from "/@/options/appOptions";
import {
    downloadBlob,
    renderCopyImageBlob,
    type CopyImagePlan,
} from "/@/components/editor/graph/copyImage";
import { projectImageFileName, serializeProjectForImage } from "./projectFile";
import { embedPngText, extractPngText, isPngBytes } from "./pngText";

/** 导出图片内嵌工程数据使用的 PNG 文本块关键字 */
export const PROJECT_IMAGE_KEYWORD = "lwdesgin";

/** 把工程数据（.lwd 容器，Base64 文本）写入 PNG 字节（iTXt，UTF-8） */
export async function embedProjectInPng(
    png: Uint8Array,
    appConfig: AppConfig
): Promise<Uint8Array> {
    const text = await serializeProjectForImage(appConfig);
    return embedPngText(png, PROJECT_IMAGE_KEYWORD, text);
}

/** 从 PNG 字节读取内嵌的工程文本，非本工具导出的图片返回 null */
export function extractProjectFromPng(png: Uint8Array): string | null {
    if (!isPngBytes(png)) return null;
    return extractPngText(png, PROJECT_IMAGE_KEYWORD);
}

/** 导出图片参数（名称、分辨率、透明度、是否内嵌工程数据） */
export interface ExportImageOptions {
    /** 文件名（不含扩展名或带 .png 均可；缺省使用工程标题） */
    fileName?: string;
    /** 输出倍率（相对画布坐标），默认 2x */
    scale?: number;
    /** 自定义输出宽度（px），与 height 同时有效时优先于 scale */
    width?: number;
    /** 自定义输出高度（px） */
    height?: number;
    /** 透明背景：不填充画布背景色，保留 PNG 透明通道 */
    transparent?: boolean;
    /** 是否内嵌工程数据（默认 true，关闭后图片无法再导入还原组件） */
    embedProject?: boolean;
}

/**
 * 导出图片：按参数渲染整页组件为 PNG（已在 renderCopyImageBlob 中做无损压缩），
 * 默认内嵌当前完整工程数据（.lwd 容器经 Base64 文本写入 iTXt）后下载。
 * 返回下载的文件名。
 */
export async function exportGraphImagePng(
    graph: Graph,
    plan: CopyImagePlan,
    appConfig: AppConfig,
    options: ExportImageOptions = {}
): Promise<string> {
    const png = await renderCopyImageBlob(graph, plan, {
        scale: options.scale,
        width: options.width,
        height: options.height,
        transparent: options.transparent,
    });
    const bytes = new Uint8Array(await png.arrayBuffer());
    const output =
        options.embedProject === false
            ? bytes
            : await embedProjectInPng(bytes, appConfig);
    const blob = new Blob([output.buffer as ArrayBuffer], {
        type: "image/png",
    });
    const fileName = projectImageFileName(options.fileName ?? appConfig.title);
    downloadBlob(blob, fileName);
    return fileName;
}

/**
 * 从导入的图片文件中读取内嵌的工程文本（"LWD:" 前缀的 Base64 容器，
 * 统一交给 parseProjectFile 校验；旧版内嵌明文 JSON 的图片不再兼容）。
 */
export async function readProjectTextFromImageFile(
    file: Blob
): Promise<string | null> {
    const buffer = await file.arrayBuffer();
    return extractProjectFromPng(new Uint8Array(buffer));
}
