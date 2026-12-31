import { useEffect, useRef, useState } from "react";
import { Button, Input, Popconfirm, Tooltip } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import type { Page } from "/@/options/appOptions";
import { translate } from "/@/utils/translate";

export interface PageBarProps {
  pages: Page[];
  currentIndex: number;
  onSwitch: (index: number) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onRename: (index: number, title: string) => void;
}

/** 设计器多页面标签栏：切换、新增、删除、双击重命名 */
export function PageBar({
  pages,
  currentIndex,
  onSwitch,
  onAdd,
  onRemove,
  onRename,
}: PageBarProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingIndex !== null) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingIndex]);

  const startRename = (index: number) => {
    setEditingIndex(index);
    setDraft(pages[index]?.title ?? "");
  };

  const commitRename = (index: number) => {
    const nextTitle = draft.trim();
    if (nextTitle) onRename(index, nextTitle);
    setEditingIndex(null);
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 4,
        height: 34,
        flexShrink: 0,
        padding: "0 8px",
        background: "#fff",
        borderBottom: "1px solid #ececec",
        overflowX: "auto",
      }}
    >
      {pages.map((page, index) => {
        const active = index === currentIndex;
        return (
          <div
            key={index}
            onClick={() => onSwitch(index)}
            onDoubleClick={() => startRename(index)}
            title={translate("shell.page.renameHint")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              height: 24,
              padding: "0 8px",
              borderRadius: 4,
              cursor: "pointer",
              whiteSpace: "nowrap",
              fontSize: 12,
              color: active ? "#1677ff" : "#555",
              background: active ? "#e6f4ff" : "transparent",
              border: active ? "1px solid #91caff" : "1px solid transparent",
            }}
          >
            {editingIndex === index ? (
              <Input
                ref={inputRef as never}
                size="small"
                value={draft}
                style={{ width: 90, height: 20 }}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => commitRename(index)}
                onPressEnter={() => commitRename(index)}
                onClick={(event) => event.stopPropagation()}
              />
            ) : (
              <span>{page.title || translate("shell.page.untitled")}</span>
            )}
            {active && pages.length > 1 && (
              <Popconfirm
                title={translate("shell.page.removeConfirm")}
                okText={translate("system.confirm")}
                cancelText={translate("system.cancel")}
                onConfirm={(event) => {
                  event?.stopPropagation?.();
                  onRemove(index);
                }}
                onCancel={(event) => event?.stopPropagation?.()}
              >
                <Button
                  size="small"
                  type="text"
                  danger
                  style={{ width: 18, height: 18, minWidth: 18, padding: 0 }}
                  icon={<DeleteOutlined style={{ fontSize: 11 }} />}
                  onClick={(event) => event.stopPropagation()}
                />
              </Popconfirm>
            )}
          </div>
        );
      })}
      <Tooltip title={translate("shell.page.add")}>
        <Button
          size="small"
          type="text"
          icon={<PlusOutlined />}
          onClick={onAdd}
          style={{ flexShrink: 0 }}
        />
      </Tooltip>
    </div>
  );
}

export default PageBar;
