import { useState } from "react";
import { Button, Input, InputNumber, Select, Switch } from "antd";
import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { DebouncedColor } from "../../common/inputColor";
import { ImageSelect } from "../../common/selectImage";
import { OptionModal } from "../../common/optionModal";
import { translate } from "/@/utils/translate";

interface IndicatorLightValue {
  value?: unknown;
  dataType?: string;
  currentPattern?: string;
  patternArr?: string[];
  labelData?: string[];
  colorData?: string[];
  correspondingWords?: string[];
  shapes?: { current?: string; shapeArr?: string[] };
  imgData?: string[];
  options?: unknown[];
  bindingTypes?: string[];
}

const fallbackColors = ["#ff0000", "#0037ff"];

/** 指示灯多状态编辑器（颜色/图片模式）。 */
export function IndicatorLightAttrEditor({
  field,
  value,
  onChange,
}: AttributeRendererProps) {
  const [configureOpen, setConfigureOpen] = useState(false);
  const attr = (value && typeof value === "object"
    ? value
    : {}) as IndicatorLightValue;
  const patternArr = attr.patternArr?.length
    ? attr.patternArr
    : ["indicator.pattern.color", "indicator.pattern.image"];
  const labelData = attr.labelData?.length
    ? attr.labelData
    : [translate("indicator.state.off"), translate("indicator.state.on")];
  const colorData = attr.colorData ?? fallbackColors;
  const imgData = attr.imgData ?? ["", ""];
  const correspondingWords = attr.correspondingWords ?? ["", ""];
  const shapeArr = attr.shapes?.shapeArr ?? [
    "indicator.shape.circle",
    "indicator.shape.rectangle",
  ];
  const currentPattern = attr.currentPattern ?? "indicator.pattern.color";
  const stateCount = Math.max(
    labelData.length,
    colorData.length,
    imgData.length,
    correspondingWords.length
  );

  const patch = (next: Partial<IndicatorLightValue>) => {
    onChange({ ...attr, ...next });
  };

  return (
    <EditorRow label={field.label}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
          }}
        >
          <Select
            size="small"
            style={{ width: 100 }}
            value={currentPattern}
            options={patternArr.map((item) => ({
              label: translate(item),
              value: item,
            }))}
            onChange={(nextPattern) => patch({ currentPattern: nextPattern })}
          />
          <Select
            size="small"
            style={{ width: 90 }}
            value={attr.shapes?.current ?? "indicator.shape.circle"}
            options={shapeArr.map((item) => ({
              label: translate(item),
              value: item,
            }))}
            onChange={(current) => patch({ shapes: { shapeArr, current } })}
          />
          <Button size="small" onClick={() => setConfigureOpen(true)}>
            {translate("chart.indicator.option")}
          </Button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 13, color: "#888" }}>{translate("common.currentValue")}</span>
          {attr.dataType === "number" || typeof attr.value === "number" ? (
            <InputNumber
              size="small"
              value={typeof attr.value === "number" ? attr.value : undefined}
              onChange={(nextValue) => patch({ value: nextValue ?? 0 })}
            />
          ) : (
            <Switch
              size="small"
              checked={Boolean(attr.value)}
              onChange={(checked) => patch({ value: checked })}
            />
          )}
        </div>

        {Array.from({ length: stateCount }).map((_, index) => (
          <div
            key={index}
            style={{
              border: "1px solid #f0f0f0",
              borderRadius: 4,
              padding: 6,
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 14, color: "#999", fontSize: 13 }}>
                {index + 1}
              </span>
              <Input
                size="small"
                value={labelData[index] ?? ""}
                placeholder={translate("indicator.stateName")}
                onChange={(event) => {
                  const nextLabels = [...labelData];
                  nextLabels[index] = event.target.value;
                  patch({ labelData: nextLabels });
                }}
              />
            </div>
            {currentPattern === "indicator.pattern.image" ? (
              <ImageSelect
                value={imgData[index] ?? ""}
                onChange={(url) => {
                  const nextImages = [...imgData];
                  nextImages[index] = url ?? "";
                  patch({ imgData: nextImages });
                }}
              />
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <DebouncedColor
                  value={colorData[index] ?? fallbackColors[index % 2]}
                  style={{ width: 72 }}
                  onChange={(color) => {
                    const nextColors = [...colorData];
                    nextColors[index] = color;
                    patch({ colorData: nextColors });
                  }}
                />
                <Input
                  size="small"
                  value={correspondingWords[index] ?? ""}
                  placeholder={translate("common.correspondingText")}
                  onChange={(event) => {
                    const nextWords = [...correspondingWords];
                    nextWords[index] = event.target.value;
                    patch({ correspondingWords: nextWords });
                  }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
      {configureOpen ? (
        <OptionModal
          attr={attr as never}
          visible={configureOpen}
          onChange={(nextAttr) => {
            onChange(nextAttr as never);
            setConfigureOpen(false);
          }}
        />
      ) : null}
    </EditorRow>
  );
}

export default IndicatorLightAttrEditor;
