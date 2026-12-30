import { Button, Input, InputNumber } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { DebouncedColor } from "../../common/inputColor";
import { translate } from "/@/utils/translate";

interface LegendItem {
  name?: string;
  color?: string;
  type?: string;
  dataKey?: string;
  [key: string]: unknown;
}

interface LegendValue {
  value?: unknown[];
  lengendList?: LegendItem[];
  saveDataArr?: unknown[];
}

const palette = [
  "#386db3",
  "#57C181",
  "#2CABE2",
  "#FE504F",
  "#F8E71C",
  "#BD10E0",
];

/** 图表数据项/图例编辑器，直接读写 { value, lengendList, saveDataArr } 纯值对象。 */
export function LegendAttrEditor({
  field,
  value,
  values: allValues,
  onChange,
}: AttributeRendererProps) {
  const attr = (value && typeof value === "object" ? value : {}) as LegendValue;
  const items = Array.isArray(attr.lengendList) ? attr.lengendList : [];
  const values = Array.isArray(attr.value) ? attr.value : [];
  const saveDataArr = Array.isArray(attr.saveDataArr)
    ? attr.saveDataArr
    : [];
  const lineValues = field.props?.lineValues === true;
  const xAxisData = Array.isArray(allValues.xAxisData)
    ? allValues.xAxisData
    : [];

  const commit = (
    nextItems: LegendItem[],
    nextValues: unknown[],
    nextSaveDataArr: unknown[]
  ) => {
    onChange({
      ...attr,
      lengendList: nextItems,
      value: nextValues,
      saveDataArr: nextSaveDataArr,
    });
  };

  const changeItem = (index: number, patch: Partial<LegendItem>) => {
    const nextItems = items.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    commit(nextItems, values, saveDataArr);
  };

  const changeValue = (index: number, nextValue: number | null) => {
    const nextValues = [...values];
    nextValues[index] = nextValue ?? undefined;
    commit(items, nextValues, saveDataArr);
  };

  const changeSeriesValue = (
    seriesIndex: number,
    pointIndex: number,
    nextValue: number | null
  ) => {
    const nextSaveDataArr = saveDataArr.map((series) =>
      Array.isArray(series) ? [...series] : []
    );
    if (!nextSaveDataArr[seriesIndex]) {
      nextSaveDataArr[seriesIndex] = [];
    }
    nextSaveDataArr[seriesIndex][pointIndex] = nextValue ?? undefined;
    commit(items, values, nextSaveDataArr);
  };

  const addItem = () => {
    const baseItem = items[0] ?? {};
    const nextItems: LegendItem[] = [
      ...items,
      {
        ...baseItem,
        name: translate("chart.legend.itemName", {
          index: items.length + 1,
        }),
        color: palette[items.length % palette.length],
      },
    ];
    commit(nextItems, [...values, undefined], [...saveDataArr, []]);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    commit(
      items.filter((_, idx) => idx !== index),
      values.filter((_, idx) => idx !== index),
      saveDataArr.filter((_, idx) => idx !== index)
    );
  };

  return (
    <EditorRow label={field.label}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {items.map((item, index) => (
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
              <Input
                size="small"
                value={item.name ?? ""}
                placeholder={translate("general.legendName")}
                onChange={(event) =>
                  changeItem(index, { name: event.target.value })
                }
              />
              <Button
                size="small"
                type="text"
                danger
                icon={<DeleteOutlined />}
                disabled={items.length <= 1}
                onClick={() => removeItem(index)}
              />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 13, color: "#888" }}>
                {translate("general.color")}
              </span>
              <DebouncedColor
                value={item.color ?? palette[index % palette.length]}
                style={{ width: "72px" }}
                onChange={(color) => changeItem(index, { color })}
              />
              {!lineValues && (
                  <InputNumber
                    size="small"
                    style={{ width: 90 }}
                    value={
                      typeof values[index] === "number"
                        ? (values[index] as number)
                        : undefined
                    }
                    onChange={(nextValue) => changeValue(index, nextValue)}
                  />
              )}
            </div>
            {lineValues &&
              (xAxisData.length ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {xAxisData.map((xValue, pointIndex) => {
                    const seriesData = saveDataArr[index];
                    const pointValue = Array.isArray(seriesData)
                      ? seriesData[pointIndex]
                      : undefined;
                    return (
                      <div
                        key={pointIndex}
                        style={{ display: "flex", alignItems: "center", gap: 6 }}
                      >
                        <span
                          title={String(xValue ?? "")}
                          style={{
                            width: 60,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            fontSize: 13,
                            color: "#888",
                          }}
                        >
                          {String(xValue ?? "")}
                        </span>
                        <InputNumber
                          size="small"
                          style={{ width: 90 }}
                          value={
                            typeof pointValue === "number"
                              ? pointValue
                              : undefined
                          }
                          onChange={(nextValue) =>
                            changeSeriesValue(index, pointIndex, nextValue)
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <span style={{ fontSize: 13, color: "#888" }}>
                  {translate("chart.field.xAxisDataRequired")}
                </span>
              ))}
          </div>
        ))}
        <Button size="small" icon={<PlusOutlined />} onClick={addItem}>
          {translate("chart.legend.addItem")}
        </Button>
      </div>
    </EditorRow>
  );
}

export default LegendAttrEditor;
