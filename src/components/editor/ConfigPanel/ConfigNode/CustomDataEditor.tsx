import { useEffect, useState } from "react";
import { Button, Divider, Input, message } from "antd";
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
 * 左侧属性变化会同步刷新文本；应用文本时只回写能匹配上的节点参数或样式。
 */
export function CustomDataEditor({
  cell,
  fields,
  onChange,
  refreshKey,
}: CustomDataEditorProps) {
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
      <Divider titlePlacement="start">
        {translate("customData.title")}
      </Divider>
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
    </div>
  );
}

export default CustomDataEditor;
