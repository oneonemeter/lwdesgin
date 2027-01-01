import { Button } from "antd";
import { UndoOutlined } from "@ant-design/icons";
import type {
  AttributeRendererProps,
  AttributeValues,
} from "../core/types";
import { EditorRow } from "./EditorRow";
import { DebouncedColor } from "../../common/inputColor";
import { translate } from "/@/utils/translate";

/** 单个可分项设置颜色的数据项，color 为当前生效的颜色（含默认色）。 */
export interface ItemColorOption {
  name: string;
  color?: string;
  key?: string;
}

type ResolveItems = (values: AttributeValues) => ItemColorOption[];

/**
 * 数据项分项颜色编辑器。
 * 通过 field.props.resolveItems 从当前组件数据中解析出数据项列表，
 * 值以 `{ [数据项名]: 颜色 }` 的形式保存，仅记录被单独覆盖的数据项。
 */
export function ItemColorsAttrEditor({
  field,
  value,
  values,
  onChange,
}: AttributeRendererProps) {
  const resolve = field.props?.resolveItems as ResolveItems | undefined;
  let items: ItemColorOption[] = [];
  if (typeof resolve === "function") {
    try {
      items = resolve(values);
    } catch {
      items = [];
    }
  }

  const overrides: Record<string, string> = {};
  if (value && typeof value === "object" && !Array.isArray(value)) {
    Object.entries(value as Record<string, unknown>).forEach(([key, raw]) => {
      if (typeof raw === "string" && raw.trim()) {
        overrides[key] = raw.trim();
      }
    });
  }

  const updateAt = (key: string, color: string) => {
    onChange({ ...overrides, [key]: color });
  };

  const resetAt = (key: string) => {
    const next = { ...overrides };
    delete next[key];
    onChange(next);
  };

  return (
    <EditorRow label={field.label}>
      {items.length ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            maxHeight: 220,
            overflowY: "auto",
          }}
        >
          {items.map((item, index) => {
            const key = item.key ?? item.name;
            const overridden = Boolean(overrides[key]);
            const color = overrides[key] ?? item.color ?? "#386db3";
            return (
              <div
                key={`${key}-${index}`}
                style={{ display: "flex", alignItems: "center", gap: 6 }}
              >
                <span
                  title={item.name}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontSize: 13,
                  }}
                >
                  {item.name}
                </span>
                <DebouncedColor
                  value={color}
                  style={{ width: "56px" }}
                  onChange={(nextColor) => updateAt(key, nextColor)}
                />
                {overridden ? (
                  <Button
                    size="small"
                    type="text"
                    title={translate("chart.field.itemColorReset")}
                    icon={<UndoOutlined />}
                    onClick={() => resetAt(key)}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <span style={{ fontSize: 13, color: "#888" }}>
          {translate("chart.field.itemColorsEmpty")}
        </span>
      )}
    </EditorRow>
  );
}

export default ItemColorsAttrEditor;
