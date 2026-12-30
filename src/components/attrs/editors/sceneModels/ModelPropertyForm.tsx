import { useEffect, useRef, useState, type ReactNode } from "react";
import { Input, InputNumber, Select, Switch } from "antd";
import type {
  Viewport3DModelItem,
  Viewport3DModelType,
} from "/@/interface/viewport3d";
import { translate } from "/@/utils/translate";
import { modelDisplayName } from "./helpers";

/** 模型地址输入框：输入时先保留草稿，停顿或失焦后再提交，避免逐字触发重新加载 */
function UrlField({
  value,
  onCommit,
}: {
  value: string;
  onCommit: (next: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    const next = draft.trim();
    if (next === value.trim()) return undefined;
    const timer = window.setTimeout(() => commitRef.current(next), 700);
    return () => window.clearTimeout(timer);
  }, [draft, value]);

  const commitNow = () => {
    const next = draft.trim();
    if (next !== value.trim()) {
      commitRef.current(next);
    } else if (draft !== value) {
      setDraft(value);
    }
  };

  return (
    <Input
      size="small"
      value={draft}
      placeholder={translate("viewport3d.model.urlPlaceholder")}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commitNow}
      onPressEnter={commitNow}
    />
  );
}

export interface ModelPropertyFormProps {
  model: Viewport3DModelItem;
  /** 在完整模型列表中的序号（从 0 开始），用于未命名模型的显示 */
  index: number;
  onPatch: (patch: Partial<Viewport3DModelItem>) => void;
  /** 标题右侧额外操作，例如弹窗中的删除按钮 */
  extra?: ReactNode;
}

/**
 * 单个 3D 模型属性编辑表单：侧边栏内联编辑与弹窗编辑共用。
 * 包含名称、类型、自定义模型地址、坐标、旋转、缩放与冷水机组状态。
 */
export function ModelPropertyForm({
  model,
  index,
  onPatch,
  extra,
}: ModelPropertyFormProps) {
  const numberInput = (
    key: "x" | "y" | "z" | "rotationY" | "scale",
    title: string,
    step = 0.5
  ) => (
    <InputNumber
      size="small"
      style={{ width: "100%" }}
      value={model[key]}
      step={key === "rotationY" ? 15 : step}
      precision={key === "scale" ? 2 : 1}
      title={title}
      onChange={(next) =>
        onPatch({ [key]: typeof next === "number" ? next : 0 })
      }
    />
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: 6,
        border: "1px solid #d9e2f0",
        borderRadius: 6,
        background: "#fafcff",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 4,
          minHeight: 20,
          fontSize: 11,
          fontWeight: 600,
          color: "#4b5b73",
        }}
      >
        <span
          style={{
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={modelDisplayName(model, index)}
        >
          {translate("viewport3d.model.editing", {
            name: modelDisplayName(model, index),
          })}
        </span>
        {extra}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
          gap: 4,
        }}
      >
        <Input
          size="small"
          value={model.name}
          placeholder={translate("viewport3d.model.namePlaceholder")}
          onChange={(event) => onPatch({ name: event.target.value })}
        />
        <Select
          size="small"
          style={{ width: "100%" }}
          value={model.type}
          options={[
            {
              value: "chiller",
              label: translate("viewport3d.model.typeChiller"),
            },
            {
              value: "custom",
              label: translate("viewport3d.model.typeCustom"),
            },
          ]}
          onChange={(next) =>
            onPatch({ type: next as Viewport3DModelType })
          }
        />
      </div>

      {model.type === "custom" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <span style={{ fontSize: 11, color: "#8c8c8c" }}>
            {translate("viewport3d.model.url")}
          </span>
          <UrlField value={model.url} onCommit={(url) => onPatch({ url })} />
          <span style={{ fontSize: 10, color: "#a6a6a6" }}>
            {translate("viewport3d.model.urlHint")}
          </span>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 4,
        }}
      >
        {numberInput("x", translate("viewport3d.model.x"))}
        {numberInput("y", translate("viewport3d.model.y"))}
        {numberInput("z", translate("viewport3d.model.z"))}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 4,
        }}
      >
        {numberInput("rotationY", translate("viewport3d.model.rotationY"))}
        {numberInput("scale", translate("viewport3d.model.scale"), 0.1)}
      </div>

      {model.type === "chiller" && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "4px 10px",
            fontSize: 12,
            color: "#555",
          }}
        >
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Switch
              size="small"
              checked={model.power}
              onChange={(checked) => onPatch({ power: checked })}
            />
            {translate("chiller.field.power")}
          </label>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Switch
              size="small"
              checked={model.alarm}
              onChange={(checked) => onPatch({ alarm: checked })}
            />
            {translate("chiller.field.alarm")}
          </label>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Switch
              size="small"
              checked={model.fault}
              onChange={(checked) => onPatch({ fault: checked })}
            />
            {translate("chiller.field.fault")}
          </label>
        </div>
      )}
    </div>
  );
}

export default ModelPropertyForm;
