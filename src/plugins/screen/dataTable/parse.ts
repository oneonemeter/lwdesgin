export interface DataTableColumn {
  title: string;
  dataIndex: string;
  width?: number;
  align?: "left" | "center" | "right";
}

export type DataTableRow = Record<string, string>;

type DataTableAlign = NonNullable<DataTableColumn["align"]>;

const ALIGN_VALUES: DataTableAlign[] = ["left", "center", "right"];

function cellText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/**
 * 解析列定义：每行一列，格式 `标题|字段|宽度|对齐`，后两项可省略。
 * 字段省略时取标题；标题与字段都为空时生成 col{index}。
 */
export function parseDataTableColumns(input: unknown): DataTableColumn[] {
  const text = String(input ?? "").trim();
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [rawTitle = "", rawKey = "", rawWidth = "", rawAlign = ""] = line
        .split("|")
        .map((part) => part.trim());
      const dataIndex = rawKey || rawTitle || `col${index}`;
      const width = Number(rawWidth);
      const align = ALIGN_VALUES.includes(rawAlign as DataTableAlign)
        ? (rawAlign as DataTableAlign)
        : undefined;
      return {
        title: rawTitle || dataIndex,
        dataIndex,
        ...(Number.isFinite(width) && width > 0 ? { width } : {}),
        ...(align ? { align } : {}),
      } satisfies DataTableColumn;
    });
}

function splitRowText(text: string): string[] {
  return text.split("|").map((cell) => cell.trim());
}

function normalizeRowSource(input: unknown): unknown[] {
  if (input == null) return [];
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        return normalizeRowSource(JSON.parse(trimmed));
      } catch {
        // 非合法 JSON 时按文本行处理
      }
    }
    return trimmed
      .split(/\r?\n/)
      .filter((line) => line.trim() !== "")
      .map(splitRowText);
  }
  if (Array.isArray(input)) return input;
  if (typeof input === "object") {
    return Object.entries(input as Record<string, unknown>);
  }
  return [[input]];
}

/**
 * 解析行数据，统一输出 `{ [dataIndex]: string }` 记录数组。
 * 支持对象数组、二维数组、`|` 分隔的文本行以及键值对象；
 * 列定义为空时对象行保留原键，数组行使用 col0、col1…
 */
export function parseDataTableRows(
  input: unknown,
  columns: DataTableColumn[] = []
): DataTableRow[] {
  return normalizeRowSource(input).map((row) => {
    const record: DataTableRow = {};
    if (Array.isArray(row)) {
      if (columns.length) {
        columns.forEach((column, index) => {
          record[column.dataIndex] = cellText(row[index]);
        });
      } else {
        row.forEach((cell, index) => {
          record[`col${index}`] = cellText(cell);
        });
      }
      return record;
    }
    if (row && typeof row === "object") {
      const source = row as Record<string, unknown>;
      if (columns.length) {
        columns.forEach((column, index) => {
          const raw =
            source[column.dataIndex] !== undefined
              ? source[column.dataIndex]
              : source[column.title] !== undefined
                ? source[column.title]
                : source[`col${index}`];
          record[column.dataIndex] = cellText(raw);
        });
      } else {
        Object.entries(source).forEach(([key, value]) => {
          record[key] = cellText(value);
        });
      }
      return record;
    }
    if (columns.length) record[columns[0].dataIndex] = cellText(row);
    else record.col0 = cellText(row);
    return record;
  });
}
