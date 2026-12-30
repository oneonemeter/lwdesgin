import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Input, Popconfirm, Select } from "antd";
import {
  DeleteOutlined,
  ExpandOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { useX6Cell } from "../x6/X6CellContext";
import {
  createViewport3DModel,
  nextViewport3DModelId,
  normalizeViewport3DMaxModels,
  normalizeViewport3DModels,
  type Viewport3DModelItem,
  type Viewport3DModelType,
} from "/@/interface/viewport3d";
import { setSelectedViewport3DModel } from "/@/interface/viewport3dSelection";
import { translate } from "/@/utils/translate";
import { ModelPropertyForm } from "./sceneModels/ModelPropertyForm";
import { SceneModelsDialog } from "./sceneModels/SceneModelsDialog";
import {
  filterIndexedModels,
  modelDisplayName,
  nextDefaultModelName,
  type ModelTypeFilter,
} from "./sceneModels/helpers";
import { useSelectedModelId } from "./sceneModels/useModelSelection";

/** 列表区域最大高度：超过后内部滚动，避免把面板其它属性顶走 */
const LIST_MAX_HEIGHT = 200;

/** 通过属性面板新增模型时的默认摆放位置：第一个居中，其余按环形向外排列 */
function defaultModelPlacement(index: number) {
  if (index <= 0) return { x: 0, z: 0 };
  const ring = Math.ceil(index / 6);
  const angle = ((index - 1) % 6) * (Math.PI / 3);
  const radius = 5 * ring;
  return {
    x: Number((Math.cos(angle) * radius).toFixed(1)),
    z: Number((Math.sin(angle) * radius).toFixed(1)),
  };
}

/**
 * 3D 视口模型列表编辑器：
 * - 列表固定高度内部滚动，支持搜索、类型筛选、清空与展开到弹窗（树形结构）编辑；
 * - 选中单个模型后在列表下方编辑其属性（名称、类型、地址、位置、旋转、缩放、状态）；
 * - 支持添加内置冷水机组与自定义地址模型（GLB / GLTF）；
 * - 模型数量受视口 maxModels 属性限制，默认 64。
 */
export function SceneModelsAttrEditor({
  field,
  value,
  values,
  onChange,
}: AttributeRendererProps) {
  const cell = useX6Cell();
  const nodeId = cell?.id;
  const maxModels = normalizeViewport3DMaxModels(values.maxModels);
  const models = normalizeViewport3DModels(value, maxModels);
  const storeSelectedId = useSelectedModelId(nodeId);
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(null);
  const selectedId = nodeId ? storeSelectedId : localSelectedId;
  const selectedIndex = models.findIndex((model) => model.id === selectedId);
  const selectedModel = selectedIndex >= 0 ? models[selectedIndex] : null;

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<ModelTypeFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const filtered = useMemo(
    () => filterIndexedModels(models, query, typeFilter),
    [models, query, typeFilter]
  );

  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());

  const selectModel = (id: string | null) => {
    if (nodeId) setSelectedViewport3DModel(nodeId, id);
    else setLocalSelectedId(id);
  };

  // 选中模型（含从视口点击或新增）时，将列表内对应行滚入可视区域
  useEffect(() => {
    if (!selectedId) return;
    const row = rowRefs.current.get(selectedId);
    const container = listRef.current;
    if (!row || !container) return;
    const rowRect = row.getBoundingClientRect();
    const boxRect = container.getBoundingClientRect();
    if (rowRect.top < boxRect.top) {
      container.scrollTop -= boxRect.top - rowRect.top;
    } else if (rowRect.bottom > boxRect.bottom) {
      container.scrollTop += rowRect.bottom - boxRect.bottom;
    }
  }, [selectedId, models.length, query, typeFilter]);

  const commit = (next: Viewport3DModelItem[]) => onChange(next);

  const patchModel = (id: string, patch: Partial<Viewport3DModelItem>) => {
    commit(
      models.map((model) => (model.id === id ? { ...model, ...patch } : model))
    );
  };

  const addModel = (type: Viewport3DModelType) => {
    if (models.length >= maxModels) return;
    const id = nextViewport3DModelId(models);
    const placement = defaultModelPlacement(models.length);
    const baseName = translate(
      type === "custom"
        ? "viewport3d.model.customDefaultName"
        : "chiller.name"
    );
    const created = createViewport3DModel(models.length + 1, {
      id,
      type,
      name: nextDefaultModelName(baseName, models),
      power: type === "chiller",
      ...placement,
    });
    commit([...models, created]);
    selectModel(id);
  };

  const removeModel = (id: string) => {
    const index = models.findIndex((model) => model.id === id);
    const next = models.filter((model) => model.id !== id);
    commit(next);
    if (selectedId === id) {
      const fallback = next[Math.min(Math.max(index, 0), next.length - 1)];
      selectModel(fallback ? fallback.id : null);
    }
  };

  const clearModels = () => {
    commit([]);
    selectModel(null);
  };

  const limitReached = models.length >= maxModels;

  return (
    <EditorRow label={field.label}>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11, color: "#8c8c8c" }}>
            {`${models.length} / ${maxModels}`}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
            {models.length > 0 && (
              <Popconfirm
                title={translate("viewport3d.model.clearConfirm", {
                  count: models.length,
                })}
                okText={translate("system.confirm")}
                cancelText={translate("system.cancel")}
                onConfirm={clearModels}
              >
                <Button size="small" type="text" danger>
                  {translate("viewport3d.model.clear")}
                </Button>
              </Popconfirm>
            )}
            <Button
              size="small"
              type="text"
              icon={<ExpandOutlined />}
              onClick={() => setDialogOpen(true)}
            >
              {translate("viewport3d.model.expand")}
            </Button>
          </div>
        </div>

        {models.length > 0 && (
          <div style={{ display: "flex", gap: 6 }}>
            <Input
              size="small"
              allowClear
              prefix={<SearchOutlined />}
              placeholder={translate("viewport3d.model.searchPlaceholder")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              size="small"
              style={{ width: 96, flex: "none" }}
              value={typeFilter}
              options={[
                {
                  value: "all",
                  label: translate("viewport3d.model.filterAll"),
                },
                {
                  value: "chiller",
                  label: translate("viewport3d.model.typeChiller"),
                },
                {
                  value: "custom",
                  label: translate("viewport3d.model.typeCustom"),
                },
              ]}
              onChange={(next) => setTypeFilter(next as ModelTypeFilter)}
            />
          </div>
        )}

        {models.length > 0 && (
          <div
            ref={listRef}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 3,
              maxHeight: LIST_MAX_HEIGHT,
              overflowY: "auto",
              overflowX: "hidden",
            }}
          >
            {filtered.map(({ model, index }) => {
              const active = model.id === selectedId;
              const typeLabel =
                model.type === "custom"
                  ? translate("viewport3d.model.typeCustom")
                  : translate("viewport3d.model.typeChiller");
              const label = modelDisplayName(model, index);
              return (
                <div
                  key={model.id}
                  ref={(element) => {
                    if (element) rowRefs.current.set(model.id, element);
                    else rowRefs.current.delete(model.id);
                  }}
                  role="button"
                  tabIndex={0}
                  title={label}
                  onClick={() => selectModel(model.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      selectModel(model.id);
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    flex: "none",
                    padding: "3px 6px",
                    borderRadius: 4,
                    cursor: "pointer",
                    border: active
                      ? "1px solid #1677ff"
                      : "1px solid #eceff3",
                    background: active ? "#eef5ff" : "#fff",
                  }}
                >
                  <span
                    title={typeLabel}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      flex: "none",
                      background:
                        model.type === "custom" ? "#722ed1" : "#1677ff",
                    }}
                  />
                  <span
                    style={{
                      color: "#999",
                      fontSize: 11,
                      minWidth: 14,
                      flex: "none",
                    }}
                  >
                    {index + 1}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      fontSize: 12,
                    }}
                  >
                    {label}
                  </span>
                  <Button
                    size="small"
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    title={translate("viewport3d.model.remove")}
                    onClick={(event) => {
                      event.stopPropagation();
                      removeModel(model.id);
                    }}
                  />
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div
                style={{
                  fontSize: 12,
                  color: "#999",
                  padding: "8px 2px",
                  textAlign: "center",
                }}
              >
                {translate("viewport3d.model.noMatch")}
              </div>
            )}
          </div>
        )}

        {models.length === 0 && (
          <div
            style={{
              fontSize: 12,
              color: "#999",
              padding: "4px 2px",
            }}
          >
            {translate("viewport3d.model.empty")}
          </div>
        )}

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Button
            size="small"
            icon={<PlusOutlined />}
            disabled={limitReached}
            onClick={() => addModel("chiller")}
          >
            {translate("viewport3d.model.add")}
          </Button>
          <Button
            size="small"
            icon={<PlusOutlined />}
            disabled={limitReached}
            onClick={() => addModel("custom")}
          >
            {translate("viewport3d.model.addCustom")}
          </Button>
        </div>

        {selectedModel ? (
          <ModelPropertyForm
            model={selectedModel}
            index={selectedIndex}
            onPatch={(patch) => patchModel(selectedModel.id, patch)}
          />
        ) : (
          models.length > 0 && (
            <div
              style={{
                fontSize: 11,
                color: "#8c8c8c",
                padding: "4px 2px",
              }}
            >
              {translate("viewport3d.model.selectHint")}
            </div>
          )
        )}
      </div>

      <SceneModelsDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        models={models}
        maxModels={maxModels}
        selectedId={selectedId}
        onSelect={selectModel}
        onPatch={patchModel}
        onAdd={addModel}
        onRemove={removeModel}
      />
    </EditorRow>
  );
}

export default SceneModelsAttrEditor;
