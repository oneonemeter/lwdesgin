/* eslint-disable react-refresh/only-export-components -- 归一化工具与编辑器组件放在一起便于维护 */
import { Input, InputNumber, Select, Switch, Button } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { DebouncedColor } from "../../common/inputColor";
import { ImageSelect } from "../../common/selectImage";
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
const BOOLEAN_TYPES = ["boolean", "number"];

/** 归一化触发条件：开关量为 true/false，模拟量为 [min, max] 区间。 */
export function normalizeIndicatorOptions(
  dataType: string,
  options?: unknown[]
): unknown[] {
  if (dataType === "number") {
    if (options?.length) {
      return options.map((option) =>
        Array.isArray(option) ? option : [Number(option), Number(option)]
      );
    }
    return [
      [0, 0],
      [1, 1],
    ];
  }
  if (options?.length) return options;
  return [false, true];
}

/** 指示灯多状态编辑器：触发条件与颜色/图片统一在每个状态下配置。 */
export function IndicatorLightAttrEditor({
  field,
  value,
  onChange,
}: AttributeRendererProps) {
  const attr = (value && typeof value === "object"
    ? value
    : {}) as IndicatorLightValue;
  const dataType = attr.dataType ?? (typeof attr.value === "number" ? "number" : "boolean");
  const patternArr = attr.patternArr?.length
    ? attr.patternArr
    : ["indicator.pattern.color", "indicator.pattern.image"];
  const labelData = attr.labelData?.length
    ? attr.labelData
    : [translate("indicator.state.off"), translate("indicator.state.on")];
  const colorData = attr.colorData?.length
    ? attr.colorData
    : fallbackColors;
  const imgData = attr.imgData?.length ? attr.imgData : ["", ""];
  const correspondingWords = attr.correspondingWords ?? ["", ""];
  const shapeArr = attr.shapes?.shapeArr ?? [
    "indicator.shape.circle",
    "indicator.shape.rectangle",
  ];
  const currentPattern = attr.currentPattern ?? "indicator.pattern.color";
  const options = normalizeIndicatorOptions(dataType, attr.options);

  const patch = (next: Partial<IndicatorLightValue>) => {
    onChange({ ...attr, ...next });
  };

  const changeDataType = (nextType: string) => {
    if (nextType === dataType) return;
    if (nextType === "number") {
      // 开关量 → 模拟量：触发条件转为区间，状态数量不变
      patch({
        dataType: nextType,
        value: Number(attr.value ?? 0),
        options: options.map(() => [0, 0]),
      });
    } else {
      // 模拟量 → 开关量：固定 true/false 两态
      patch({
        dataType: nextType,
        value: Boolean(attr.value),
        options: [false, true],
        labelData: labelData.slice(0, 2),
        colorData: colorData.slice(0, 2),
        imgData: imgData.slice(0, 2),
        correspondingWords: correspondingWords.slice(0, 2),
      });
    }
  };

  const setOptionAt = (index: number, next: unknown) => {
    const nextOptions = [...options];
    nextOptions[index] = next;
    patch({ options: nextOptions });
  };

  const removeState = (index: number) => {
    if (dataType === "boolean" || options.length <= 1) return;
    const splice = (arr: unknown[]) => {
      const copy = [...arr];
      copy.splice(index, 1);
      return copy;
    };
    patch({
      options: splice(options),
      labelData: splice(labelData) as string[],
      colorData: splice(colorData) as string[],
      imgData: splice(imgData) as string[],
      correspondingWords: splice(correspondingWords) as string[],
    });
  };

  const addState = () => {
    if (dataType === "boolean") return;
    const count = options.length;
    const nextOptions = [...options, [0, 0]];
    const fill = (arr: unknown[] | undefined, value: string) => {
      const copy = [...(arr ?? [])];
      copy[count] = value;
      return copy;
    };
    patch({
      options: nextOptions,
      labelData: fill(labelData, "") as string[],
      colorData: fill(colorData, fallbackColors[count % 2]) as string[],
      imgData: fill(imgData, "") as string[],
      correspondingWords: fill(correspondingWords, "") as string[],
    });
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
            value={dataType}
            options={BOOLEAN_TYPES.map((type) => ({
              value: type,
              label: translate(
                type === "number"
                  ? "indicator.dataType.number"
                  : "indicator.dataType.boolean"
              ),
            }))}
            onChange={changeDataType}
          />
          <Select
            size="small"
            style={{ width: 88 }}
            value={currentPattern}
            options={patternArr.map((item) => ({
              label: translate(item),
              value: item,
            }))}
            onChange={(nextPattern) => patch({ currentPattern: nextPattern })}
          />
          <Select
            size="small"
            style={{ width: 88 }}
            value={attr.shapes?.current ?? "indicator.shape.circle"}
            options={shapeArr.map((item) => ({
              label: translate(item),
              value: item,
            }))}
            onChange={(current) => patch({ shapes: { shapeArr, current } })}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 13, color: "#888" }}>
            {translate("common.currentValue")}
          </span>
          {dataType === "number" ? (
            <InputNumber
              size="small"
              value={typeof attr.value === "number" ? attr.value : Number(attr.value ?? 0)}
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

        {options.map((option, index) => (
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
              <span style={{ fontSize: 12, color: "#888", whiteSpace: "nowrap" }}>
                {translate("indicator.trigger")}
              </span>
              {dataType === "number" ? (
                <>
                  <InputNumber
                    size="small"
                    style={{ width: 62 }}
                    value={(option as number[])?.[0]}
                    onChange={(nextValue) => {
                      const range = [...(option as number[])] as number[];
                      range[0] = nextValue ?? 0;
                      if (range[0] > range[1]) range[1] = range[0];
                      setOptionAt(index, range);
                    }}
                  />
                  <span style={{ color: "#999" }}>-</span>
                  <InputNumber
                    size="small"
                    style={{ width: 62 }}
                    value={(option as number[])?.[1]}
                    onChange={(nextValue) => {
                      const range = [...(option as number[])] as number[];
                      range[1] = nextValue ?? 0;
                      if (range[1] < range[0]) range[0] = range[1];
                      setOptionAt(index, range);
                    }}
                  />
                </>
              ) : (
                <Select
                  size="small"
                  style={{ width: 84 }}
                  value={String(Boolean(option))}
                  options={[
                    { value: "false", label: "false" },
                    { value: "true", label: "true" },
                  ]}
                  onChange={(next) => setOptionAt(index, next !== "false")}
                />
              )}
              {dataType === "number" && options.length > 1 ? (
                <Button
                  size="small"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => removeState(index)}
                />
              ) : null}
            </div>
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

        {dataType === "number" ? (
          <Button
            size="small"
            block
            icon={<PlusOutlined />}
            onClick={addState}
          >
            {translate("indicator.addState")}
          </Button>
        ) : null}
      </div>
    </EditorRow>
  );
}

export default IndicatorLightAttrEditor;
