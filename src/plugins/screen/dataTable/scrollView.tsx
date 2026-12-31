import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import {
  SCREEN_ACCENT,
  SCREEN_BORDER,
  SCREEN_FILL,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
  animationName,
  toNumber,
} from "../shared";
import { interactionStyle } from "../../antd/widgetRuntime";
import type { DataTableColumn, DataTableRow } from "./parse";

interface DataTableScrollViewProps {
  node: Node;
  columns: DataTableColumn[];
  rows: DataTableRow[];
  values: LooseObject;
}

/** 数据表格的滚动模式：运行态下对超出容器的行做无缝轮播，设计态静态展示 */
function DataTableScrollView({
  node,
  columns,
  rows,
  values,
}: DataTableScrollViewProps) {
  const runtime = isRuntimeMode();
  const rowHeight = Math.max(18, toNumber(values.rowHeight, 32));
  const fontSize = Math.max(10, toNumber(values.fontSize, 14));
  const textColor =
    typeof values.color === "string" && values.color ? values.color : SCREEN_TEXT;
  const headerColor =
    typeof values.headerColor === "string" && values.headerColor
      ? values.headerColor
      : SCREEN_ACCENT;
  const speed = Math.max(5, toNumber(values.speed, 30));
  const showHeader = values.showHeader !== false && columns.length > 0;
  const animated = runtime && values.autoScroll === true && rows.length > 1;
  const emptyText =
    String(values.emptyText ?? "").trim() || translate("screen.table.empty");
  const name = animationName("table", node?.id);
  const duration = Math.max(4, (rows.length * rowHeight) / speed);

  const cellStyle = (column: DataTableColumn, index: number) => ({
    flex: column.width ? `0 0 ${column.width}px` : 1,
    minWidth: 0,
    padding: "0 8px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap" as const,
    textAlign: column.align ?? (index === 0 ? "left" : "center"),
  });

  const renderRow = (row: DataTableRow, rowIndex: number, keyPrefix: string) => (
    <div
      key={`${keyPrefix}-${rowIndex}`}
      style={{
        display: "flex",
        alignItems: "center",
        height: rowHeight,
        fontSize,
        color: textColor,
        background:
          values.stripe !== false && rowIndex % 2 === 1
            ? SCREEN_FILL
            : "transparent",
        borderBottom: SCREEN_BORDER,
      }}
    >
      {columns.map((column, cellIndex) => (
        <span key={column.dataIndex} style={cellStyle(column, cellIndex)}>
          {row[column.dataIndex] ?? ""}
        </span>
      ))}
    </div>
  );

  const rowsNode = rows.length ? (
    rows.map((row, index) => renderRow(row, index, "row"))
  ) : (
    <div
      style={{
        height: rowHeight,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: SCREEN_TEXT_DIM,
        fontSize: 12,
      }}
    >
      {emptyText}
    </div>
  );

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        border: SCREEN_BORDER,
        borderRadius: 6,
        ...interactionStyle(),
      }}
    >
      {showHeader ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: rowHeight,
            flexShrink: 0,
            fontSize,
            fontWeight: 600,
            color: headerColor,
            borderBottom: SCREEN_BORDER,
            background: SCREEN_FILL,
          }}
        >
          {columns.map((column, index) => (
            <span key={column.dataIndex} style={cellStyle(column, index)}>
              {column.title}
            </span>
          ))}
        </div>
      ) : null}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
          position: "relative",
        }}
      >
        {animated ? (
          <>
            <style>{`@keyframes ${name}{from{transform:translateY(0)}to{transform:translateY(-50%)}}`}</style>
            <div style={{ animation: `${name} ${duration}s linear infinite` }}>
              {rowsNode}
              {rows.map((row, index) => renderRow(row, index, "dup"))}
            </div>
          </>
        ) : (
          <div>{rowsNode}</div>
        )}
      </div>
    </div>
  );
}

export { DataTableScrollView };
export default DataTableScrollView;
