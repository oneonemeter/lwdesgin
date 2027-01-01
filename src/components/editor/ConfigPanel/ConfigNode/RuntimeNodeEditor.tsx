import { useEffect, useState } from "react";
import { Button, Input, Select, Tag } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import EditorGraph from "../../graph";
import type { Cell } from "@antv/x6";
import type {
  NodeRuntime,
  RuntimeBinding,
  RuntimeBindingTarget,
} from "/@/runtime/types";
import {
  createRuntimeId,
  normalizeNodeRuntime,
} from "/@/runtime/normalize";
import { translate } from "/@/utils/translate";
import { EventsEditor } from "../runtime/RuntimeEditors";

const TARGETS: RuntimeBindingTarget[] = [
  "value",
  "visible",
  "disabled",
  "fill",
  "color",
  "animation",
  "sound",
];

function readRuntime(cell: Cell | undefined): NodeRuntime {
  return normalizeNodeRuntime(cell?.data?.runtime);
}

/**
 * 节点“交互”页签：值/显隐/样式绑定与节点事件。
 * 配置保存在 node.data.runtime，不污染 values 字段。
 */
export function RuntimeNodeEditor({ id }: { id: string }) {
  const [runtime, setRuntime] = useState<NodeRuntime>(() =>
    readRuntime(EditorGraph.graph?.getCellById(id))
  );

  useEffect(() => {
    const cell = EditorGraph.graph?.getCellById(id);
    if (!cell) return undefined;
    const sync = () => setRuntime(readRuntime(cell));
    sync();
    cell.on("change:data", sync);
    return () => {
      cell.off("change:data", sync);
    };
  }, [id]);

  const commit = (next: NodeRuntime) => {
    setRuntime(next);
    const cell = EditorGraph.graph?.getCellById(id);
    if (!cell) return;
    const data = { ...(cell.data ?? {}), runtime: next };
    if (cell.replaceData) cell.replaceData(data);
    else if (cell.setData) cell.setData(data);
  };

  const bindings = runtime.bindings ?? [];
  const updateBinding = (index: number, patch: Partial<RuntimeBinding>) => {
    commit({
      ...runtime,
      bindings: bindings.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    });
  };

  return (
    <div
      style={{
        width: "100%",
        boxSizing: "border-box",
        padding: "8px 12px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 13 }}>
        {translate("runtime.binding.title")}
      </div>
      <div style={{ color: "#888", fontSize: 12, lineHeight: 1.5 }}>
        {translate("runtime.binding.hint")}
      </div>
      {bindings.length === 0 ? (
        <div style={{ color: "#999", fontSize: 12 }}>
          {translate("runtime.binding.empty")}
        </div>
      ) : null}
      {bindings.map((binding, index) => (
        <div
          key={binding.id ?? index}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            padding: 6,
            border: "1px solid #ececec",
            borderRadius: 6,
            background: "var(--lw-panel-bg-soft)",
          }}
        >
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <Tag style={{ margin: 0 }}>{index + 1}</Tag>
            <Select
              size="small"
              style={{ width: 96 }}
              value={binding.target}
              options={TARGETS.map((target) => ({
                value: target,
                label: translate(`runtime.binding.target.${target}`),
              }))}
              onChange={(target: RuntimeBindingTarget) =>
                updateBinding(index, {
                  target,
                  mode: target === "value" ? binding.mode ?? "oneWay" : undefined,
                })
              }
            />
            {binding.target === "value" && (
              <Select
                size="small"
                style={{ width: 82 }}
                value={binding.mode ?? "oneWay"}
                options={[
                  { value: "oneWay", label: translate("runtime.binding.mode.oneWay") },
                  { value: "twoWay", label: translate("runtime.binding.mode.twoWay") },
                ]}
                onChange={(mode) => updateBinding(index, { mode })}
              />
            )}
            <Button
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() =>
                commit({
                  ...runtime,
                  bindings: bindings.filter((_, idx) => idx !== index),
                })
              }
            />
          </div>
          <Input
            size="small"
            value={binding.expression}
            placeholder={translate("runtime.binding.expressionPlaceholder")}
            onChange={(event) =>
              updateBinding(index, { expression: event.target.value })
            }
          />
        </div>
      ))}
      <Button
        size="small"
        icon={<PlusOutlined />}
        onClick={() =>
          commit({
            ...runtime,
            bindings: [
              ...bindings,
              {
                id: createRuntimeId("binding"),
                target: "value",
                expression: "",
                mode: "oneWay",
                enabled: true,
              },
            ],
          })
        }
      >
        {translate("runtime.binding.add")}
      </Button>

      <div style={{ fontWeight: 600, fontSize: 13, marginTop: 4 }}>
        {translate("runtime.event.title")}
      </div>
      <EventsEditor
        events={runtime.events ?? []}
        allowedTypes={["click", "dblclick", "change"]}
        onChange={(events) => commit({ ...runtime, events })}
      />
    </div>
  );
}

export default RuntimeNodeEditor;
