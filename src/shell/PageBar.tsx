import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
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
  /** 页签栏右侧扩展区域（如主题 / 语言切换） */
  extra?: ReactNode;
}

/** 设计器多页面标签栏：切换、新增、删除、双击重命名 */
export function PageBar({
  pages,
  currentIndex,
  onSwitch,
  onAdd,
  onRemove,
  onRename,
  extra,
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
        background: "var(--lw-panel-bg)",
        borderBottom: "1px solid var(--lw-border-color)",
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
              color: active ? "var(--lw-accent)" : "var(--lw-text-muted)",
              background: active ? "var(--lw-accent-bg)" : "transparent",
              border: active
                ? "1px solid var(--lw-accent-border)"
                : "1px solid transparent",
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
      {extra ? (
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexShrink: 0,
            paddingLeft: 8,
          }}
        >
          {extra}
        </div>
      ) : null}
    </div>
  );
}

export default PageBar;
