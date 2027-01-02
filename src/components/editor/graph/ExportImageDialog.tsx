/* eslint-disable react-refresh/only-export-components -- 命令式打开的独立弹窗，组件与打开函数放在一起便于维护 */
import { createRoot } from "react-dom/client";
import { Form, Input, InputNumber, Modal, Segmented, Switch } from "antd";
import { useState } from "react";
import { translate } from "/@/utils/translate";
import {
    COPY_IMAGE_DEFAULT_SCALE,
    COPY_IMAGE_MAX_PIXELS,
    COPY_IMAGE_MAX_SIDE,
    resolveRenderPixels,
} from "./copyImage";

export type ExportImageScaleMode = "1" | "2" | "3" | "4" | "custom";

export interface ExportImageDialogOptions {
    /** 默认文件名（工程标题） */
    name: string;
    /** 导出范围 1x 时的画布坐标宽高，用于推算像素尺寸 */
    baseWidth: number;
    baseHeight: number;
    scale?: number;
    transparent?: boolean;
    embedProject?: boolean;
}

export interface ExportImageDialogResult {
    fileName: string;
    scale?: number;
    width?: number;
    height?: number;
    transparent: boolean;
    embedProject: boolean;
}

interface ExportImageDialogProps {
    open: boolean;
    defaults: ExportImageDialogOptions;
    onOk: (result: ExportImageDialogResult) => void;
    onCancel: () => void;
}

const SCALE_MODES: ExportImageScaleMode[] = ["1", "2", "3", "4"];

function initialScaleMode(scale?: number): ExportImageScaleMode {
    const value = Number(scale);
    if (SCALE_MODES.includes(String(value) as ExportImageScaleMode)) {
        return String(value) as ExportImageScaleMode;
    }
    return String(COPY_IMAGE_DEFAULT_SCALE) as ExportImageScaleMode;
}

/**
 * 导出图片对话框：可修改文件名、分辨率（倍率或自定义宽高）、透明背景与是否内嵌工程数据。
 */
function ExportImageDialog({
    open,
    defaults,
    onOk,
    onCancel,
}: ExportImageDialogProps) {
    const baseWidth = Math.max(1, defaults.baseWidth);
    const baseHeight = Math.max(1, defaults.baseHeight);
    const area = { x: 0, y: 0, width: baseWidth, height: baseHeight };
    const [name, setName] = useState(defaults.name);
    const [mode, setMode] = useState<ExportImageScaleMode>(() =>
        initialScaleMode(defaults.scale)
    );
    const initialPixels = resolveRenderPixels(area, {
        scale: Number(initialScaleMode(defaults.scale)),
    });
    const [customWidth, setCustomWidth] = useState<number | null>(
        initialPixels.width
    );
    const [customHeight, setCustomHeight] = useState<number | null>(
        initialPixels.height
    );
    const [transparent, setTransparent] = useState(
        defaults.transparent === true
    );
    const [embedProject, setEmbedProject] = useState(
        defaults.embedProject !== false
    );

    const nameInvalid = name.trim().length === 0;
    const customWidthValid =
        typeof customWidth === "number" &&
        Number.isFinite(customWidth) &&
        customWidth >= 1 &&
        customWidth <= COPY_IMAGE_MAX_SIDE;
    const customHeightValid =
        typeof customHeight === "number" &&
        Number.isFinite(customHeight) &&
        customHeight >= 1 &&
        customHeight <= COPY_IMAGE_MAX_SIDE;
    const customPixelsValid =
        customWidthValid &&
        customHeightValid &&
        (customWidth as number) * (customHeight as number) <=
            COPY_IMAGE_MAX_PIXELS;
    const customInvalid = mode === "custom" && !customPixelsValid;

    const previewPixels =
        mode === "custom"
            ? customPixelsValid
                ? { width: customWidth as number, height: customHeight as number }
                : null
            : resolveRenderPixels(area, { scale: Number(mode) });

    const canSubmit = !nameInvalid && !customInvalid;

    const handleModeChange = (value: string | number) => {
        const next = String(value) as ExportImageScaleMode;
        if (next === mode) return;
        if (next === "custom" && mode !== "custom") {
            const pixels = resolveRenderPixels(area, { scale: Number(mode) });
            setCustomWidth(pixels.width);
            setCustomHeight(pixels.height);
        }
        setMode(next);
    };

    const handleWidthChange = (value: number | null) => {
        if (value == null || !Number.isFinite(value)) {
            setCustomWidth(null);
            return;
        }
        const nextWidth = Math.round(value);
        setCustomWidth(nextWidth);
        setCustomHeight(
            Math.max(1, Math.round((nextWidth * baseHeight) / baseWidth))
        );
    };

    const handleHeightChange = (value: number | null) => {
        if (value == null || !Number.isFinite(value)) {
            setCustomHeight(null);
            return;
        }
        const nextHeight = Math.round(value);
        setCustomHeight(nextHeight);
        setCustomWidth(
            Math.max(1, Math.round((nextHeight * baseWidth) / baseHeight))
        );
    };

    const handleOk = () => {
        if (!canSubmit) return;
        const result: ExportImageDialogResult = {
            fileName: name.trim(),
            transparent,
            embedProject,
        };
        if (mode === "custom") {
            result.width = customWidth as number;
            result.height = customHeight as number;
        } else {
            result.scale = Number(mode);
        }
        onOk(result);
    };

    const hintStyle = { fontSize: 12, opacity: 0.65, lineHeight: "18px" };

    return (
        <Modal
            title={translate("editor.exportImage.title")}
            width={420}
            centered
            open={open}
            okText={translate("editor.exportImage.confirm")}
            cancelText={translate("system.cancel")}
            okButtonProps={{ disabled: !canSubmit }}
            onOk={handleOk}
            onCancel={onCancel}
            destroyOnHidden
        >
            <Form layout="vertical" style={{ marginBottom: 0 }}>
                <Form.Item
                    label={translate("editor.exportImage.fileName")}
                    validateStatus={nameInvalid ? "error" : undefined}
                    help={
                        nameInvalid
                            ? translate("editor.exportImage.fileNameRequired")
                            : undefined
                    }
                    style={{ marginBottom: 12 }}
                >
                    <Input
                        value={name}
                        placeholder={translate(
                            "editor.exportImage.fileNamePlaceholder"
                        )}
                        addonAfter=".png"
                        allowClear
                        onChange={(event) => setName(event.target.value)}
                    />
                </Form.Item>
                <Form.Item
                    label={translate("editor.exportImage.resolution")}
                    style={{ marginBottom: 8 }}
                >
                    <Segmented
                        block
                        value={mode}
                        options={[
                            ...SCALE_MODES.map((value) => ({
                                label: `${value}x`,
                                value,
                            })),
                            {
                                label: translate("editor.exportImage.custom"),
                                value: "custom",
                            },
                        ]}
                        onChange={handleModeChange}
                    />
                </Form.Item>
                {mode === "custom" ? (
                    <Form.Item style={{ marginBottom: 8 }}>
                        <div
                            style={{
                                display: "flex",
                                gap: 8,
                                alignItems: "center",
                            }}
                        >
                            <InputNumber
                                style={{ flex: 1 }}
                                min={1}
                                max={COPY_IMAGE_MAX_SIDE}
                                precision={0}
                                value={customWidth}
                                addonAfter="px"
                                onChange={handleWidthChange}
                            />
                            <span>×</span>
                            <InputNumber
                                style={{ flex: 1 }}
                                min={1}
                                max={COPY_IMAGE_MAX_SIDE}
                                precision={0}
                                value={customHeight}
                                addonAfter="px"
                                onChange={handleHeightChange}
                            />
                        </div>
                    </Form.Item>
                ) : null}
                <div
                    style={{
                        marginBottom: 14,
                        fontSize: 12,
                        color: customInvalid
                            ? "var(--ant-color-error, #ff4d4f)"
                            : undefined,
                        opacity: customInvalid ? 1 : 0.65,
                    }}
                >
                    {customInvalid
                        ? translate("editor.exportImage.customInvalid", {
                              side: COPY_IMAGE_MAX_SIDE,
                              pixels: COPY_IMAGE_MAX_PIXELS / 1_000_000,
                          })
                        : translate("editor.exportImage.sizeInfo", {
                              width: previewPixels?.width ?? 0,
                              height: previewPixels?.height ?? 0,
                              side: COPY_IMAGE_MAX_SIDE,
                          })}
                </div>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 12,
                    }}
                >
                    <div>
                        <div>{translate("editor.exportImage.transparent")}</div>
                        <div style={hintStyle}>
                            {translate("editor.exportImage.transparentHint")}
                        </div>
                    </div>
                    <Switch checked={transparent} onChange={setTransparent} />
                </div>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <div>
                        <div>
                            {translate("editor.exportImage.embedProject")}
                        </div>
                        <div style={hintStyle}>
                            {translate(
                                "editor.exportImage.embedProjectHint"
                            )}
                        </div>
                    </div>
                    <Switch
                        checked={embedProject}
                        onChange={setEmbedProject}
                    />
                </div>
            </Form>
        </Modal>
    );
}

/** 打开导出图片对话框，确认返回导出参数，取消返回 null。 */
export function openExportImageDialog(
    defaults: ExportImageDialogOptions
): Promise<ExportImageDialogResult | null> {
    return new Promise((resolve) => {
        const container = document.createElement("div");
        document.body.appendChild(container);
        const root = createRoot(container);
        const unmount = () => {
            root.unmount();
            container.remove();
        };

        root.render(
            <ExportImageDialog
                open
                defaults={defaults}
                onOk={(result) => {
                    unmount();
                    resolve(result);
                }}
                onCancel={() => {
                    unmount();
                    resolve(null);
                }}
            />
        );
    });
}

export default openExportImageDialog;
