import type { Graph } from "@antv/x6";
import type { AppConfig } from "/@/options/appOptions";
import {
    downloadBlob,
    renderCopyImageBlob,
    type CopyImagePlan,
} from "/@/components/editor/graph/copyImage";
import { projectImageFileName, serializeProjectFile } from "./projectFile";
import { embedPngText, extractPngText, isPngBytes } from "./pngText";

/** 导出图片内嵌工程数据使用的 PNG 文本块关键字 */
export const PROJECT_IMAGE_KEYWORD = "lwdesgin";

/** 把工程数据写入 PNG 字节（iTXt，UTF-8） */
export function embedProjectInPng(
    png: Uint8Array,
    appConfig: AppConfig
): Uint8Array {
    return embedPngText(
        png,
        PROJECT_IMAGE_KEYWORD,
        serializeProjectFile(appConfig)
    );
}

/** 从 PNG 字节读取内嵌的工程 JSON 文本，非本工具导出的图片返回 null */
export function extractProjectFromPng(png: Uint8Array): string | null {
    if (!isPngBytes(png)) return null;
    return extractPngText(png, PROJECT_IMAGE_KEYWORD);
}

/**
 * 导出图片：渲染整页组件为 PNG，内嵌当前完整工程数据（含各页面组件）后下载。
 * 返回下载的文件名。
 */
export async function exportGraphImagePng(
    graph: Graph,
    plan: CopyImagePlan,
    appConfig: AppConfig
): Promise<string> {
    const png = await renderCopyImageBlob(graph, plan);
    const bytes = new Uint8Array(await png.arrayBuffer());
    const embedded = embedProjectInPng(bytes, appConfig);
    const blob = new Blob([embedded.buffer as ArrayBuffer], {
        type: "image/png",
    });
    const fileName = projectImageFileName(appConfig.title);
    downloadBlob(blob, fileName);
    return fileName;
}

/** 从导入的图片文件中读取内嵌工程 JSON 文本 */
export async function readProjectTextFromImageFile(
    file: Blob
): Promise<string | null> {
    const buffer = await file.arrayBuffer();
    return extractProjectFromPng(new Uint8Array(buffer));
}
