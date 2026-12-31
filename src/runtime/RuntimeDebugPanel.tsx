import { useEffect, useReducer, useState } from "react";
import { Button, Input, InputNumber, Switch, Tag } from "antd";
import { CloseOutlined, BugOutlined, DeleteOutlined } from "@ant-design/icons";
import type { RuntimeStore } from "./store";
import type { RuntimeVariableState } from "./types";
import { translate } from "/@/utils/translate";

interface RuntimeDebugPanelProps {
  store: RuntimeStore | null;
}

function formatTime(time: number) {
  const date = new Date(time);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function TextVariableInput({
  value,
  onCommit,
}: {
  value: unknown;
  onCommit: (next: string) => void;
}) {
  const [draft, setDraft] = useState(value == null ? "" : String(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(value == null ? "" : String(value));
  }, [value, focused]);
  return (
    <Input
      size="small"
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        setFocused(false);
        onCommit(draft);
      }}
      onPressEnter={(event) => {
        (event.target as HTMLInputElement).blur();
      }}
    />
  );
}

function VariableEditor({
  store,
  name,
  state,
}: {
  store: RuntimeStore;
  name: string;
  state: RuntimeVariableState;
}) {
  const type = state.definition.type ?? "any";
  const value = state.value;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(80px, 1fr) 72px minmax(100px, 1.3fr)",
        gap: 6,
        alignItems: "center",
        padding: "4px 0",
        borderBottom: "1px solid #f0f0f0",
      }}
    >
      <div style={{ overflow: "hidden", textOverflow: "ellipsis" }} title={name}>
        <span style={{ fontWeight: 500 }}>{name}</span>
        {state.definition.label ? (
          <span style={{ color: "#999", marginLeft: 4, fontSize: 11 }}>
            {state.definition.label}
          </span>
        ) : null}
      </div>
      <Tag style={{ margin: 0, textAlign: "center" }}>{type}</Tag>
      {type === "boolean" ? (
        <Switch
          size="small"
          checked={Boolean(value)}
          onChange={(checked) => store.setVariable(name, checked)}
        />
      ) : type === "number" ? (
        <InputNumber
          size="small"
          style={{ width: "100%" }}
          value={typeof value === "number" ? value : Number(value) || 0}
          onChange={(next) => {
            if (next != null) store.setVariable(name, Number(next));
          }}
        />
      ) : (
        <TextVariableInput
          value={value}
          onCommit={(next) => store.setVariable(name, next)}
        />
      )}
    </div>
  );
}

/** 预览调试面板：查看/修改变量、查看数据源与事件日志 */
export function RuntimeDebugPanel({ store }: RuntimeDebugPanelProps) {
  const [open, setOpen] = useState(false);
  const [, force] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    if (!store) return undefined;
    const offStore = store.subscribe(() => force());
    const offLogs = store.subscribeLogs(() => force());
    return () => {
      offStore();
      offLogs();
    };
  }, [store]);

  if (!store) return null;
  const snapshot = store.getSnapshot();
  const entries = Object.entries(snapshot.variables);
  const logs = store.getLogs().slice().reverse();
  const sources = store.getPageRuntime().sources ?? [];

  if (!open) {
    return (
      <Button
        type="primary"
        shape="round"
        icon={<BugOutlined />}
        onClick={() => setOpen(true)}
        style={{ position: "fixed", right: 16, bottom: 16, zIndex: 4100 }}
      >
        {translate("runtime.debug.title")}
      </Button>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        right: 16,
        bottom: 16,
        width: 380,
        maxWidth: "calc(100vw - 32px)",
        maxHeight: "72vh",
        display: "flex",
        flexDirection: "column",
        background: "#fff",
        color: "#1f1f1f",
        border: "1px solid #d9d9d9",
        borderRadius: 8,
        boxShadow: "0 8px 28px rgba(0, 0, 0, 0.18)",
        zIndex: 4100,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          background: "#fafafa",
          borderBottom: "1px solid #f0f0f0",
          fontWeight: 600,
        }}
      >
        <span>{translate("runtime.debug.title")}</span>
        <Button
          size="small"
          type="text"
          icon={<CloseOutlined />}
          onClick={() => setOpen(false)}
        />
      </div>
      <div style={{ padding: "8px 12px", overflowY: "auto", flex: 1 }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>
          {translate("runtime.debug.variables")}
        </div>
        {entries.length === 0 ? (
          <div style={{ color: "#999", fontSize: 12, paddingBottom: 6 }}>
            {translate("runtime.debug.noVariables")}
          </div>
        ) : (
          entries.map(([name, state]) => (
            <VariableEditor
              key={name}
              store={store}
              name={name}
              state={state}
            />
          ))
        )}

        <div style={{ fontWeight: 600, margin: "10px 0 4px" }}>
          {translate("runtime.debug.sources")}
        </div>
        {sources.length === 0 ? (
          <div style={{ color: "#999", fontSize: 12 }}>
            {translate("runtime.debug.noSources")}
          </div>
        ) : (
          sources.map((source) => (
            <div
              key={source.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12,
                padding: "2px 0",
              }}
            >
              <span>{source.id}</span>
              <span style={{ color: "#666" }}>
                {translate("runtime.debug.sourceInfo", {
                  type: source.type,
                  count: source.mappings?.length ?? 0,
                })}
              </span>
            </div>
          ))
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            margin: "10px 0 4px",
          }}
        >
          <span style={{ fontWeight: 600 }}>{translate("runtime.debug.logs")}</span>
          <Button
            size="small"
            type="text"
            icon={<DeleteOutlined />}
            onClick={() => store.clearLogs()}
          >
            {translate("runtime.debug.clearLogs")}
          </Button>
        </div>
        <div style={{ maxHeight: 180, overflowY: "auto", fontSize: 12 }}>
          {logs.length === 0 ? (
            <div style={{ color: "#999" }}>{translate("runtime.debug.noLogs")}</div>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                style={{
                  display: "flex",
                  gap: 6,
                  padding: "2px 0",
                  color:
                    entry.tone === "error"
                      ? "#cf1322"
                      : entry.tone === "warn"
                        ? "#d46b08"
                        : "#555",
                }}
              >
                <span style={{ color: "#999", flexShrink: 0 }}>
                  {formatTime(entry.time)}
                </span>
                <span style={{ wordBreak: "break-all" }}>{entry.text}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default RuntimeDebugPanel;
