import type { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import { color, number, text, textArea, toggle } from "/@/components/attrs/schema";
import { isRuntimeMode } from "/@/utils/runtimeMode";
import {
  SCREEN_ACCENT,
  SCREEN_PANEL_BORDER,
  SCREEN_TEXT,
  SCREEN_TEXT_DIM,
  animationName,
  parseTableRows,
  toNumber,
} from "../shared";
import scrollTableIcon from "./scrollTable.svg";

interface ScrollTableViewProps {
  node: Node;
  values: LooseObject;
}

function ScrollTableView({ node, values }: ScrollTableViewProps) {
  const runtime = isRuntimeMode();
  const columns = String(values.columns ?? "")
    .split(/[|,]/)
    .map((item) => item.trim())
    .filter(Boolean);
  const rows = parseTableRows(values.rows);
  const columnCount = Math.max(
    columns.length,
    ...rows.map((row) => row.length),
    1
  );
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
  const animated = runtime && values.autoScroll !== false && rows.length > 1;
  const name = animationName("table", node.id);
  const duration = Math.max(4, (rows.length * rowHeight) / speed);

  const renderRow = (row: string[], rowIndex: number, keyPrefix: string) => (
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
            ? "rgba(127, 170, 255, 0.06)"
            : "transparent",
        borderBottom: `1px solid ${SCREEN_PANEL_BORDER}`,
      }}
    >
      {Array.from({ length: columnCount }).map((_, cellIndex) => (
        <span
          key={cellIndex}
          style={{
            flex: 1,
            minWidth: 0,
            padding: "0 8px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textAlign: cellIndex === 0 ? "left" : "center",
          }}
        >
          {row[cellIndex] ?? ""}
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
      {translate("screen.table.empty")}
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
        border: `1px solid ${SCREEN_PANEL_BORDER}`,
        borderRadius: 6,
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
            borderBottom: `1px solid ${SCREEN_PANEL_BORDER}`,
            background: "rgba(47, 155, 255, 0.08)",
          }}
        >
          {Array.from({ length: columnCount }).map((_, index) => (
            <span
              key={index}
              style={{
                flex: 1,
                minWidth: 0,
                padding: "0 8px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                textAlign: index === 0 ? "left" : "center",
              }}
            >
              {columns[index] ?? ""}
            </span>
          ))}
        </div>
      ) : null}
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden", position: "relative" }}>
        {animated ? (
          <>
            <style>{`@keyframes ${name}{from{transform:translateY(0)}to{transform:translateY(-50%)}}`}</style>
            <div
              style={{
                animation: `${name} ${duration}s linear infinite`,
              }}
            >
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

/** 滚动表格：列 / 行均为文本配置，运行时自动无缝滚动 */
class ScreenScrollTable extends CommonComponentPlugin {
  id = "shape-screen-scroll-table";
  name = translate("screen.scrollTable");
  group = translate("plugins.screen");
  icon = scrollTableIcon;
  size = { width: 320, height: 180 };
  runtime = { valuePath: ["rows"], valueType: "any" as const };
  fields = [
    text("columns", translate("screen.table.columns"), translate("screen.table.defaultColumns"), {
      maxLength: 200,
      description: translate("screen.table.columnsDesc"),
    }),
    textArea("rows", translate("screen.table.rows"), translate("screen.table.defaultRows"), {
      maxLength: 4000,
      description: translate("screen.table.rowsDesc"),
    }),
    toggle("showHeader", translate("screen.field.showHeader"), true),
    toggle("autoScroll", translate("screen.table.autoScroll"), true),
    toggle("stripe", translate("screen.table.stripe"), true),
    number("rowHeight", translate("screen.table.rowHeight"), 32, {
      min: 18,
      max: 100,
    }),
    number("fontSize", translate("screen.field.fontSize"), 14, {
      min: 10,
      max: 40,
    }),
    number("speed", translate("screen.field.speed"), 30, {
      min: 5,
      max: 300,
    }),
    color("color", translate("screen.field.color"), ""),
    color("headerColor", translate("screen.table.headerColor"), ""),
  ];

  render({ node, values }) {
    return <ScrollTableView node={node} values={values as LooseObject} />;
  }
}

export { ScreenScrollTable };
export default ScreenScrollTable;
