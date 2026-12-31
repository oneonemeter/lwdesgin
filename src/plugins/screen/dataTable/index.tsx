import { Table } from "antd";
import type { TableColumnsType } from "antd";
import { translate } from "/@/utils/translate";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";
import {
  color,
  number,
  select,
  text,
  textArea,
  toggle,
  when,
} from "/@/components/attrs/schema";
import {
  SCREEN_ACCENT,
  SCREEN_BORDER,
  SCREEN_FILL,
  SCREEN_PANEL_BORDER,
  SCREEN_TEXT,
  clamp,
  toNumber,
} from "../shared";
import { AntdWidgetProvider } from "../../antd/widgetTheme";
import { interactionStyle } from "../../antd/widgetRuntime";
import {
  parseDataTableColumns,
  parseDataTableRows,
  type DataTableColumn,
} from "./parse";
import dataTableIcon from "./dataTable.svg";
import DataTableScrollView from "./scrollView";

type TableRow = Record<string, string> & { __key: string };

const STRIPE_CLASS = "lw-data-table-stripe";

/** 数据表格：配置化列定义与行数据，支持分页，运行时可整体绑定数组变量 */
class ScreenDataTable extends CommonComponentPlugin {
  id = "shape-screen-data-table";
  name = translate("screen.dataTable");
  group = translate("plugins.screen");
  icon = dataTableIcon;
  size = { width: 520, height: 260 };
  ports = null;
  runtime = { valuePath: ["rows"], valueType: "any" as const };
  fields = [
    textArea(
      "columns",
      translate("screen.dataTable.columns"),
      translate("screen.dataTable.defaultColumns"),
      { description: translate("screen.dataTable.columnsDesc") }
    ),
    textArea(
      "rows",
      translate("screen.table.rows"),
      translate("screen.dataTable.defaultRows"),
      { description: translate("screen.table.rowsDesc") }
    ),
    toggle("showHeader", translate("screen.field.showHeader"), true),
    toggle("autoScroll", translate("screen.table.autoScroll"), false),
    number("speed", translate("screen.field.speed"), 30, {
      min: 5,
      max: 300,
      visibleWhen: when((values) => values.autoScroll === true),
    }),
    number("rowHeight", translate("screen.table.rowHeight"), 32, {
      min: 18,
      max: 100,
      visibleWhen: when((values) => values.autoScroll === true),
    }),
    toggle("stripe", translate("screen.table.stripe"), true),
    toggle("bordered", translate("screen.dataTable.bordered"), false, {
      visibleWhen: when((values) => values.autoScroll !== true),
    }),
    toggle("pagination", translate("screen.dataTable.pagination"), false, {
      visibleWhen: when((values) => values.autoScroll !== true),
    }),
    number("pageSize", translate("screen.dataTable.pageSize"), 6, {
      min: 1,
      max: 50,
      step: 1,
      visibleWhen: when(
        (values) => values.autoScroll !== true && values.pagination === true
      ),
    }),
    select(
      "size",
      translate("screen.field.size"),
      "middle",
      [
        { value: "small", labelKey: "screen.field.size.small" },
        { value: "middle", labelKey: "screen.field.size.middle" },
        { value: "large", labelKey: "screen.field.size.large" },
      ],
      { visibleWhen: when((values) => values.autoScroll !== true) }
    ),
    number("fontSize", translate("screen.field.fontSize"), 14, {
      min: 10,
      max: 32,
      step: 1,
    }),
    color("color", translate("screen.field.color"), ""),
    color("headerColor", translate("screen.table.headerColor"), ""),
    text(
      "emptyText",
      translate("screen.table.emptyText"),
      translate("screen.table.empty"),
      { maxLength: 30 }
    ),
  ];

  render({ node, values }) {
    const parsedColumns = parseDataTableColumns(values.columns);
    const rows = parseDataTableRows(values.rows, parsedColumns);
    const columns: DataTableColumn[] = parsedColumns.length
      ? parsedColumns
      : (rows[0] ? Object.keys(rows[0]) : []).map((key) => ({
          title: key,
          dataIndex: key,
        }));

    const tableColumns: TableColumnsType<TableRow> = columns.map((column) => ({
      title: column.title,
      dataIndex: column.dataIndex,
      key: column.dataIndex,
      width: column.width,
      align: column.align ?? "left",
      ellipsis: true,
    }));
    if (values.autoScroll === true) {
      return (
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
          }}
        >
          <DataTableScrollView
            node={node}
            columns={columns}
            rows={rows}
            values={values as LooseObject}
          />
        </div>
      );
    }

    const dataSource: TableRow[] = rows.map((row, index) => ({
      ...row,
      __key: String(index),
    }));

    const fontSize = clamp(Math.round(toNumber(values.fontSize, 14)), 10, 32);
    const showHeader = values.showHeader !== false;
    const stripe = values.stripe !== false;
    const bordered = values.bordered === true;
    const pagination = values.pagination === true;
    const pageSize = clamp(Math.round(toNumber(values.pageSize, 6)), 1, 50);
    const size =
      values.size === "small" || values.size === "large"
        ? values.size
        : "middle";
    const textColor =
      typeof values.color === "string" && values.color
        ? values.color
        : SCREEN_TEXT;
    const headerColor =
      typeof values.headerColor === "string" && values.headerColor
        ? values.headerColor
        : SCREEN_ACCENT;
    const emptyText =
      String(values.emptyText ?? "").trim() || translate("screen.table.empty");

    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
        }}
      >
        <AntdWidgetProvider
          fontSize={fontSize}
          colorText={textColor}
          components={{
            Table: {
              headerBg: SCREEN_FILL,
              headerColor,
              headerSplitColor: "transparent",
              borderColor: SCREEN_PANEL_BORDER,
              rowHoverBg: "transparent",
              cellFontSize: fontSize,
              cellFontSizeMD: fontSize,
              cellFontSizeSM: fontSize,
            },
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              boxSizing: "border-box",
              border: SCREEN_BORDER,
              borderRadius: 6,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              ...interactionStyle(),
            }}
          >
            {stripe ? (
              <style>{`.${STRIPE_CLASS} > td { background: ${SCREEN_FILL} !important; }`}</style>
            ) : null}
            <Table<TableRow>
              style={{ width: "100%" }}
              size={size}
              columns={tableColumns}
              dataSource={dataSource}
              rowKey="__key"
              showHeader={showHeader}
              bordered={bordered}
              locale={{ emptyText }}
              rowClassName={(_, index) =>
                stripe && (index ?? 0) % 2 === 1 ? STRIPE_CLASS : ""
              }
              pagination={
                pagination
                  ? {
                      pageSize,
                      size: "small",
                      showSizeChanger: false,
                      hideOnSinglePage: false,
                    }
                  : false
              }
            />
          </div>
        </AntdWidgetProvider>
      </div>
    );
  }
}

export { ScreenDataTable };
export default ScreenDataTable;
