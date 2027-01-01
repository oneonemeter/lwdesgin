import { useEffect, useState } from "react";
import { Button, Input, message } from "antd";
import { DownOutlined, RightOutlined } from "@ant-design/icons";
import type { Node } from "@antv/x6";
import type { AttributeField } from "/@/components/attrs/core/types";
import { translate } from "/@/utils/translate";
import { buildNodeCustomData } from "./customData";

function formatJson(value: Record<string, unknown>): string {
  return JSON.stringify(value, null, 2);
}

export interface CustomDataEditorProps {
  cell: Node;
  fields: AttributeField[];
  onChange: (data: Record<string, unknown>) => void;
  refreshKey?: unknown;
}

/**
 * 所有节点共用的参数 JSON 快照编辑器。
 *
 * 默认折叠，点击标题（带展开图标）展开；左侧属性变化会同步刷新文本；
 * 应用文本时只回写能匹配上的节点参数或样式。
 */
export function CustomDataEditor({
  cell,
  fields,
  onChange,
  refreshKey,
}: CustomDataEditorProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => formatJson(buildNodeCustomData(cell, fields)));

  useEffect(() => {
    const sync = () => {
      setText(formatJson(buildNodeCustomData(cell, fields)));
    };
    sync();
    cell.on("change:*", sync);
    return () => {
      cell.off("change:*", sync);
    };
  }, [cell, fields, refreshKey]);

  const apply = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      message.error(translate("customData.invalid"));
      return;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      message.error(translate("customData.invalid"));
      return;
    }
    onChange(parsed as Record<string, unknown>);
    setText(formatJson(buildNodeCustomData(cell, fields)));
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "4px 0",
          cursor: "pointer",
          userSelect: "none",
          fontSize: 13,
        }}
      >
        {open ? (
          <DownOutlined style={{ fontSize: 10, color: "#999" }} />
        ) : (
          <RightOutlined style={{ fontSize: 10, color: "#999" }} />
        )}
        <span>{translate("customData.title")}</span>
      </div>
      {open && (
        <>
          <Input.TextArea
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoSize={{ minRows: 8, maxRows: 20 }}
            style={{
              width: "100%",
              fontFamily: "Consolas, Monaco, monospace",
              fontSize: 12,
            }}
          />
          <div style={{ marginTop: 6 }}>
            <Button size="small" type="primary" onClick={apply}>
              {translate("customData.apply")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default CustomDataEditor;
