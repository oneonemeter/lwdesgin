import { Button, Input, Select, Space } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { translate } from "/@/utils/translate";

interface ArrTableItem {
  name?: string;
  underData?: string | number;
}

interface ArrTableValue {
  valueArr?: ArrTableItem[];
  defaultItem?: ArrTableItem;
  value?: unknown;
  typeValue?: unknown;
  typeValueArr?: unknown[];
}

/** 组合框选项编辑器，直接读写纯值领域对象。 */
export function ArrTableAttrEditor({
  field,
  value,
  onChange,
}: AttributeRendererProps) {
  const attr = (value && typeof value === "object"
    ? value
    : {}) as ArrTableValue;
  const valueArr = Array.isArray(attr.valueArr) ? attr.valueArr : [];
  const defaultItem =
    attr.defaultItem ?? (valueArr.length ? valueArr[0] : undefined);
  const defaultIndex = valueArr.findIndex(
    (item) =>
      defaultItem != null &&
      item.name === defaultItem.name &&
      item.underData === defaultItem.underData
  );

  const commit = (next: Partial<ArrTableValue>) => {
    onChange({ ...attr, ...next });
  };

  const setValueArr = (next: ArrTableItem[], nextDefault?: ArrTableItem) => {
    commit({
      valueArr: next,
      defaultItem:
        nextDefault ??
        (next.length
          ? next.find((item) => item === defaultItem) ?? next[0]
          : undefined),
    });
  };

  const changeItem = (index: number, patch: Partial<ArrTableItem>) => {
    const next = valueArr.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    const isDefault = index === defaultIndex;
    setValueArr(next, isDefault ? next[index] : defaultItem);
  };

  const addItem = () => {
    const index = valueArr.length + 1;
    const nextItem: ArrTableItem = {
        name: translate("attr.array.optionName", { index }),
      underData: String(index),
    };
    const next = [...valueArr, nextItem];
    setValueArr(next, defaultItem ?? nextItem);
  };

  const removeItem = (index: number) => {
    const next = valueArr.filter((_, idx) => idx !== index);
    if (index === defaultIndex) {
      setValueArr(next, next[0]);
    } else {
      setValueArr(next, defaultItem);
    }
  };

  return (
    <EditorRow label={field.label}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <Space size={4} wrap>
          <span style={{ color: "#888", fontSize: 13 }}>
            {translate("attr.arr.default")}
          </span>
          <Select
            size="small"
            style={{ width: 120 }}
            value={defaultIndex >= 0 ? defaultIndex : undefined}
            options={valueArr.map((item, idx) => ({
              label: `${item.name ?? ""}（${item.underData ?? ""}）`,
              value: idx,
            }))}
            onChange={(idx: number) => {
              const nextDefault = valueArr[idx];
              if (nextDefault) setValueArr(valueArr, nextDefault);
            }}
          />
          <Button size="small" icon={<PlusOutlined />} onClick={addItem}>
            {translate("attr.arr.add")}
          </Button>
        </Space>
        {valueArr.map((item, index) => (
          <div key={index} style={{ display: "flex", gap: 4 }}>
            <Input
              size="small"
              value={item.name ?? ""}
              placeholder={translate("common.name")}
              onChange={(event) =>
                changeItem(index, { name: event.target.value })
              }
            />
            <Input
              size="small"
              style={{ width: 90 }}
              value={String(item.underData ?? "")}
              placeholder={translate("common.value")}
              onChange={(event) =>
                changeItem(index, { underData: event.target.value })
              }
            />
            <Button
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => removeItem(index)}
            />
          </div>
        ))}
      </div>
    </EditorRow>
  );
}

export default ArrTableAttrEditor;
