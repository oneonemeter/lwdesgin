import { useEffect, useMemo, useState } from "react";
import { Button, Input, Modal, Select, Tree } from "antd";
import type { TreeDataNode } from "antd";
import { DeleteOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import type {
  Viewport3DModelItem,
  Viewport3DModelType,
} from "/@/interface/viewport3d";
import { translate } from "/@/utils/translate";
import { ModelPropertyForm } from "./ModelPropertyForm";
import {
  filterIndexedModels,
  modelDisplayName,
  type ModelTypeFilter,
} from "./helpers";

const TREE_EXPANDED_KEYS = ["root", "group:chiller", "group:custom"];
const TREE_ROOT_KEY = "root";

const MODEL_TYPE_META: { type: Viewport3DModelType; color: string }[] = [
  { type: "chiller", color: "#1677ff" },
  { type: "custom", color: "#722ed1" },
];

export interface SceneModelsDialogProps {
  open: boolean;
  onClose: () => void;
  models: Viewport3DModelItem[];
  maxModels: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onPatch: (id: string, patch: Partial<Viewport3DModelItem>) => void;
  onAdd: (type: Viewport3DModelType) => void;
  onRemove: (id: string) => void;
}

/**
 * 3D 视口模型展开编辑弹窗：
 * - 左侧用树形结构展示场景 → 模型类型分组 → 模型，支持搜索与类型筛选；
 * - 右侧编辑当前选中的模型，选中状态与视口、侧边栏共享。
 */
export function SceneModelsDialog({
  open,
  onClose,
  models,
  maxModels,
  selectedId,
  onSelect,
  onPatch,
  onAdd,
  onRemove,
}: SceneModelsDialogProps) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<ModelTypeFilter>("all");
  const [expandedKeys, setExpandedKeys] = useState<string[]>(
    TREE_EXPANDED_KEYS
  );

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setTypeFilter("all");
    setExpandedKeys(TREE_EXPANDED_KEYS);
  }, [open]);

  // 选中模型变化（包括新增模型、在树中或视口中选中）时，确保其所在分组展开可见
  useEffect(() => {
    if (!open || !selectedId) return;
    const selected = models.find((model) => model.id === selectedId);
    if (!selected) return;
    setExpandedKeys((prev) => {
      const needed = [TREE_ROOT_KEY, `group:${selected.type}`];
      // 始终返回新数组：树数据新增分组（如首次添加自定义模型）时需要重新下发展开状态
      if (needed.every((key) => prev.includes(key))) return [...prev];
      return [...prev, ...needed.filter((key) => !prev.includes(key))];
    });
  }, [open, selectedId, models]);

  const filtered = useMemo(
    () => filterIndexedModels(models, query, typeFilter),
    [models, query, typeFilter]
  );
  const selectedIndex = models.findIndex((model) => model.id === selectedId);
  const selectedModel = selectedIndex >= 0 ? models[selectedIndex] : null;
  const limitReached = models.length >= maxModels;

  const treeData: TreeDataNode[] = useMemo(() => {
    const groups: TreeDataNode[] = [];
    MODEL_TYPE_META.forEach(({ type, color }) => {
      const items = filtered.filter((entry) => entry.model.type === type);
      if (!items.length) return;
      groups.push({
        key: `group:${type}`,
        selectable: false,
        title: translate("viewport3d.tree.group", {
          type: translate(
            type === "custom"
              ? "viewport3d.model.typeCustom"
              : "viewport3d.model.typeChiller"
          ),
          count: items.length,
        }),
        children: items.map(({ model, index }) => {
          const label = modelDisplayName(model, index);
          return {
            key: `model:${model.id}`,
            isLeaf: true,
            title: (
              <span
                title={label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  minWidth: 0,
                  width: "100%",
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    flex: "none",
                    background: color,
                  }}
                />
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {label}
                </span>
              </span>
            ),
          };
        }),
      });
    });
    return [
      {
        key: TREE_ROOT_KEY,
        selectable: false,
        title: (
          <span style={{ fontWeight: 600 }}>
            {translate("viewport3d.tree.scene", {
              count: models.length,
              max: maxModels,
            })}
          </span>
        ),
        children: groups,
      },
    ];
  }, [filtered, maxModels, models.length]);

  const treeEmpty = models.length === 0 || filtered.length === 0;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={translate("viewport3d.dialog.title")}
      width={840}
      centered
      destroyOnHidden
      footer={
        <Button onClick={onClose}>{translate("viewport3d.dialog.close")}</Button>
      }
    >
      <div style={{ display: "flex", height: 460, marginTop: 4 }}>
        <div
          style={{
            width: 280,
            flex: "none",
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            paddingRight: 12,
            borderRight: "1px solid #eef0f4",
          }}
        >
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
              style={{ width: 112, flex: "none" }}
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
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Button
              size="small"
              icon={<PlusOutlined />}
              disabled={limitReached}
              onClick={() => onAdd("chiller")}
            >
              {translate("viewport3d.model.add")}
            </Button>
            <Button
              size="small"
              icon={<PlusOutlined />}
              disabled={limitReached}
              onClick={() => onAdd("custom")}
            >
              {translate("viewport3d.model.addCustom")}
            </Button>
          </div>
          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overflowX: "hidden",
            }}
          >
            {treeEmpty ? (
              <div
                style={{
                  padding: "24px 8px",
                  textAlign: "center",
                  fontSize: 12,
                  color: "#999",
                }}
              >
                {models.length === 0
                  ? translate("viewport3d.model.empty")
                  : translate("viewport3d.model.noMatch")}
              </div>
            ) : (
              <Tree
                blockNode
                selectable
                treeData={treeData}
                selectedKeys={selectedId ? [`model:${selectedId}`] : []}
                expandedKeys={expandedKeys}
                onExpand={(keys) =>
                  setExpandedKeys(keys.map((key) => String(key)))
                }
                onSelect={(keys) => {
                  const key = keys[0] != null ? String(keys[0]) : "";
                  if (key.startsWith("model:")) {
                    onSelect(key.slice("model:".length));
                  }
                }}
              />
            )}
          </div>
        </div>

        <div
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            overflowY: "auto",
            paddingLeft: 12,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {selectedModel ? (
            <ModelPropertyForm
              model={selectedModel}
              index={selectedIndex}
              onPatch={(patch) => onPatch(selectedModel.id, patch)}
              extra={
                <Button
                  size="small"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  title={translate("viewport3d.model.remove")}
                  onClick={() => onRemove(selectedModel.id)}
                />
              }
            />
          ) : (
            <div
              style={{
                margin: "auto",
                padding: "24px 12px",
                textAlign: "center",
                fontSize: 12,
                color: "#999",
              }}
            >
              {models.length === 0
                ? translate("viewport3d.model.empty")
                : translate("viewport3d.dialog.selectHint")}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default SceneModelsDialog;
