import type { ReactNode } from "react";
import { Button, Input, Select, Space, Tag } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type {
  RuntimeAction,
  RuntimeActionType,
  RuntimeEvent,
  RuntimeEventType,
} from "/@/runtime/types";
import { createRuntimeId } from "/@/runtime/normalize";
import { translate } from "/@/utils/translate";

const ACTION_OPTIONS: RuntimeActionType[] = [
  "setVar",
  "toggleVar",
  "navigatePage",
  "openUrl",
  "message",
  "resetVars",
  "callSource",
];

const EVENT_OPTIONS: RuntimeEventType[] = ["click", "dblclick", "change", "load", "leave"];

const actionTypeLabel = (type: RuntimeActionType) =>
  translate(`runtime.action.${type}`);

const eventTypeLabel = (type: RuntimeEventType) =>
  translate(`runtime.event.type.${type}`);

export interface ActionsEditorProps {
  actions: RuntimeAction[];
  onChange: (actions: RuntimeAction[]) => void;
  allowedTypes?: RuntimeActionType[];
}

/** 动作列表编辑器：事件、页面事件与变量监听共用 */
export function ActionsEditor({
  actions,
  onChange,
  allowedTypes = ACTION_OPTIONS,
}: ActionsEditorProps) {
  const updateAction = (index: number, patch: Partial<RuntimeAction>) => {
    onChange(actions.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };
  const removeAction = (index: number) => {
    onChange(actions.filter((_, idx) => idx !== index));
  };
  const addAction = () => {
    onChange([
      ...actions,
      { id: createRuntimeId("action"), type: allowedTypes[0] ?? "setVar" },
    ]);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {actions.length === 0 ? (
        <div style={{ color: "#999", fontSize: 12 }}>
          {translate("runtime.action.empty")}
        </div>
      ) : null}
      {actions.map((action, index) => (
        <div
          key={action.id ?? index}
          style={{
            border: "1px solid #ececec",
            borderRadius: 6,
            padding: 6,
            display: "flex",
            flexDirection: "column",
            gap: 4,
            background: "var(--lw-panel-bg-soft)",
          }}
        >
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <Tag style={{ margin: 0 }}>{index + 1}</Tag>
            <Select
              size="small"
              style={{ flex: 1 }}
              value={action.type}
              options={allowedTypes.map((type) => ({
                value: type,
                label: actionTypeLabel(type),
              }))}
              onChange={(type) =>
                updateAction(index, {
                  type,
                  target: undefined,
                  value: undefined,
                  page: undefined,
                  url: undefined,
                  text: undefined,
                  sourceId: undefined,
                })
              }
            />
            <Button
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => removeAction(index)}
            />
          </div>
          <Input
            size="small"
            value={action.condition ?? ""}
            placeholder={translate("runtime.action.conditionPlaceholder")}
            onChange={(event) => updateAction(index, { condition: event.target.value })}
          />
          {(action.type === "setVar" || action.type === "toggleVar") && (
            <Input
              size="small"
              value={action.target ?? ""}
              placeholder={translate("runtime.action.varPlaceholder")}
              onChange={(event) => updateAction(index, { target: event.target.value })}
            />
          )}
          {action.type === "setVar" && (
            <Input
              size="small"
              value={action.value ?? ""}
              placeholder={translate("runtime.action.valuePlaceholder")}
              onChange={(event) => updateAction(index, { value: event.target.value })}
            />
          )}
          {action.type === "navigatePage" && (
            <Input
              size="small"
              value={action.page == null ? "" : String(action.page)}
              placeholder={translate("runtime.action.pagePlaceholder")}
              onChange={(event) => updateAction(index, { page: event.target.value })}
            />
          )}
          {action.type === "openUrl" && (
            <Input
              size="small"
              value={action.url ?? ""}
              placeholder={translate("runtime.action.urlPlaceholder")}
              onChange={(event) => updateAction(index, { url: event.target.value })}
            />
          )}
          {action.type === "message" && (
            <Input
              size="small"
              value={action.text ?? ""}
              placeholder={translate("runtime.action.textPlaceholder")}
              onChange={(event) => updateAction(index, { text: event.target.value })}
            />
          )}
          {action.type === "resetVars" && (
            <Input
              size="small"
              value={action.target ?? ""}
              placeholder={translate("runtime.action.resetPlaceholder")}
              onChange={(event) => updateAction(index, { target: event.target.value })}
            />
          )}
          {action.type === "callSource" && (
            <>
              <Input
                size="small"
                value={action.sourceId ?? ""}
                placeholder={translate("runtime.action.sourcePlaceholder")}
                onChange={(event) =>
                  updateAction(index, { sourceId: event.target.value })
                }
              />
              <Input
                size="small"
                value={action.target ?? ""}
                placeholder={translate("runtime.action.sourceKeyPlaceholder")}
                onChange={(event) => updateAction(index, { target: event.target.value })}
              />
              <Input
                size="small"
                value={action.value ?? ""}
                placeholder={translate("runtime.action.valuePlaceholder")}
                onChange={(event) => updateAction(index, { value: event.target.value })}
              />
            </>
          )}
        </div>
      ))}
      <Button size="small" icon={<PlusOutlined />} onClick={addAction}>
        {translate("runtime.action.add")}
      </Button>
    </div>
  );
}

export interface EventsEditorProps {
  events: RuntimeEvent[];
  onChange: (events: RuntimeEvent[]) => void;
  allowedTypes?: RuntimeEventType[];
}

/** 事件列表编辑器（节点事件 / 页面事件共用） */
export function EventsEditor({
  events,
  onChange,
  allowedTypes = EVENT_OPTIONS,
}: EventsEditorProps) {
  const updateEvent = (index: number, patch: Partial<RuntimeEvent>) => {
    onChange(events.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };
  const addEvent = () => {
    onChange([
      ...events,
      { id: createRuntimeId("event"), type: allowedTypes[0] ?? "click", actions: [] },
    ]);
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {events.length === 0 ? (
        <div style={{ color: "#999", fontSize: 12 }}>
          {translate("runtime.event.empty")}
        </div>
      ) : null}
      {events.map((event, index) => (
        <div
          key={event.id ?? index}
          style={{
            border: "1px solid #e6e6e6",
            borderRadius: 6,
            padding: 8,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <Select
              size="small"
              style={{ width: 110 }}
              value={event.type}
              options={allowedTypes.map((type) => ({
                value: type,
                label: eventTypeLabel(type),
              }))}
              onChange={(type) => updateEvent(index, { type })}
            />
            <Input
              size="small"
              value={event.condition ?? ""}
              placeholder={translate("runtime.event.conditionPlaceholder")}
              onChange={(ev) => updateEvent(index, { condition: ev.target.value })}
            />
            <Button
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => onChange(events.filter((_, idx) => idx !== index))}
            />
          </div>
          <ActionsEditor
            actions={event.actions}
            onChange={(actions) => updateEvent(index, { actions })}
          />
        </div>
      ))}
      <Button size="small" icon={<PlusOutlined />} onClick={addEvent}>
        {translate("runtime.event.add")}
      </Button>
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontWeight: 600, fontSize: 13, margin: "4px 0" }}>
      <Space size={4}>{children}</Space>
    </div>
  );
}
