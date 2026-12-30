import { Button, Input } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { translate } from "/@/utils/translate";

/** 字符串数组编辑器，例如折线图的 X 轴分类值。 */
export function StringArrayAttrEditor({
  field,
  value,
  onChange,
}: AttributeRendererProps) {
  const values = Array.isArray(value) ? value.map((item) => String(item ?? "")) : [];

  const updateAt = (index: number, nextValue: string) => {
    const next = [...values];
    next[index] = nextValue;
    onChange(next);
  };

  const addItem = () => {
    onChange([...values, ""]);
  };

  const removeItem = (index: number) => {
    onChange(values.filter((_, idx) => idx !== index));
  };

  return (
    <EditorRow label={field.label}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {values.map((item, index) => (
          <div key={index} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <Input
              size="small"
              value={item}
              placeholder={translate("common.value")}
              onChange={(event) => updateAt(index, event.target.value)}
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
        <Button size="small" icon={<PlusOutlined />} onClick={addItem}>
          {translate("attr.arr.add")}
        </Button>
      </div>
    </EditorRow>
  );
}
