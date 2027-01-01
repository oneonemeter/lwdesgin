/** 新增图表共用的数据解析与配色工具（纯函数，便于单测）。 */

export const CHART_PALETTE = [
  "#386db3",
  "#57C181",
  "#2CABE2",
  "#FE504F",
  "#F8E71C",
  "#BD10E0",
  "#14B8A6",
  "#F97316",
];

export function chartColor(index: number, primary?: string): string {
  if (index < 0) return primary || CHART_PALETTE[0];
  if (index === 0 && primary) return primary;
  return CHART_PALETTE[index % CHART_PALETTE.length];
}

/** 分项颜色映射：key 为数据项名称（或序号字符串），value 为颜色。 */
export type ItemColorMap = Record<string, string>;

/** 过滤非法分项颜色，仅保留非空字符串。 */
export function normalizeItemColorMap(value: unknown): ItemColorMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const map: ItemColorMap = {};
  Object.entries(value as Record<string, unknown>).forEach(([key, raw]) => {
    if (typeof raw === "string" && raw.trim()) {
      map[key] = raw.trim();
    }
  });
  return map;
}

/** 读取某个数据项的显式分项颜色覆盖（优先名称，其次序号）。 */
export function pickItemColorOverride(
  itemColors: unknown,
  name: string | undefined,
  index: number
): string | undefined {
  const map = normalizeItemColorMap(itemColors);
  if (name && map[name]) return map[name];
  return map[String(index)];
}

/**
 * 计算数据项最终颜色，优先级：
 * 分项颜色覆盖（itemColors） > 数据内联颜色 > 主色（首项）与默认色板。
 */
export function resolveItemColor(
  itemColors: unknown,
  name: string | undefined,
  index: number,
  primary: string,
  inlineColor?: string
): string {
  const override = pickItemColorOverride(itemColors, name, index);
  if (override) return override;
  if (typeof inlineColor === "string" && inlineColor.trim()) {
    return inlineColor.trim();
  }
  return chartColor(index, primary);
}

export function toFiniteNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function parseTextLines(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input
      .map((item) => (item == null ? "" : String(item).trim()))
      .filter(Boolean);
  }
  if (typeof input !== "string") return [];
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** 解析分类标签：支持数组或 `|` / 逗号 / 换行分隔的文本。 */
export function parseLabelList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input
      .map((item) => (item == null ? "" : String(item).trim()))
      .filter(Boolean);
  }
  if (typeof input !== "string") return [];
  return input
    .split(/[|,，\r\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitColumns(line: string): string[] {
  return line.split(/[|,，]/).map((cell) => cell.trim());
}

export interface ScatterPoint {
  x: number;
  y: number;
  size?: number;
  series?: string;
}

/**
 * 解析散点数据。
 * 文本：每行 `x,y[,气泡大小[,系列名]]`；
 * JSON：`[[x, y, size?, series?], ...]` 或 `[{ x, y, size?, series? }]`。
 */
export function parseScatterPoints(input: unknown): ScatterPoint[] {
  const collect = (raw: unknown, out: ScatterPoint[]) => {
    if (!Array.isArray(raw)) return;
    raw.forEach((entry) => {
      if (Array.isArray(entry)) {
        const x = toFiniteNumber(entry[0], Number.NaN);
        const y = toFiniteNumber(entry[1], Number.NaN);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const sizeRaw = entry[2];
        const size = toFiniteNumber(sizeRaw, Number.NaN);
        const seriesRaw = entry[3];
        const series = seriesRaw == null ? undefined : String(seriesRaw).trim();
        out.push({
          x,
          y,
          ...(Number.isFinite(size) ? { size } : {}),
          ...(series ? { series } : {}),
        });
        return;
      }
      if (entry && typeof entry === "object") {
        const source = entry as Record<string, unknown>;
        const x = toFiniteNumber(source.x, Number.NaN);
        const y = toFiniteNumber(source.y, Number.NaN);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const size = toFiniteNumber(source.size, Number.NaN);
        const seriesRaw = source.series ?? source.name;
        const series =
          seriesRaw == null ? undefined : String(seriesRaw).trim();
        out.push({
          x,
          y,
          ...(Number.isFinite(size) ? { size } : {}),
          ...(series ? { series } : {}),
        });
      }
    });
  };

  if (input == null) return [];
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        const points: ScatterPoint[] = [];
        collect(
          Array.isArray(parsed)
            ? parsed
            : (parsed as LooseObject)?.points ?? [],
          points
        );
        return points;
      } catch {
        // 非合法 JSON 时回退按文本行解析
      }
    }
    const points: ScatterPoint[] = [];
    parseTextLines(trimmed).forEach((line) => {
      const parts = splitColumns(line);
      const x = toFiniteNumber(parts[0], Number.NaN);
      const y = toFiniteNumber(parts[1], Number.NaN);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      let size: number | undefined;
      let series: string | undefined;
      const third = parts[2] ?? "";
      const fourth = parts[3] ?? "";
      if (third) {
        const parsedSize = Number(third);
        if (Number.isFinite(parsedSize)) {
          size = parsedSize;
          if (fourth) series = fourth;
        } else {
          series = third;
        }
      }
      points.push({
        x,
        y,
        ...(size !== undefined ? { size } : {}),
        ...(series ? { series } : {}),
      });
    });
    return points;
  }
  const points: ScatterPoint[] = [];
  if (Array.isArray(input)) {
    collect(input, points);
  } else if (typeof input === "object") {
    collect(
      (input as LooseObject).points ?? Object.entries(input as LooseObject),
      points
    );
  }
  return points;
}

/** 按系列名分组散点，保持首次出现顺序，供选项生成与分项颜色解析复用。 */
export function groupScatterPoints(
  points: ScatterPoint[],
  fallbackName: string
): [string, ScatterPoint[]][] {
  const groups = new Map<string, ScatterPoint[]>();
  points.forEach((point) => {
    const key = point.series || fallbackName;
    const list = groups.get(key) ?? [];
    list.push(point);
    groups.set(key, list);
  });
  return Array.from(groups.entries());
}

export interface NamedValue {
  name: string;
  value: number;
  color?: string;
}

/**
 * 解析名称-数值数据。
 * 文本：每行 `名称|数值[|颜色]` 或 `名称,数值[,颜色]`；
 * JSON：`[{ name, value, color? }]` / `[[name, value, color?]]` / `{ name: value }`。
 */
export function parseNamedValues(input: unknown): NamedValue[] {
  const collect = (raw: unknown, out: NamedValue[]) => {
    if (Array.isArray(raw)) {
      raw.forEach((entry) => {
        if (Array.isArray(entry)) {
          const name = entry[0] == null ? "" : String(entry[0]).trim();
          const value = toFiniteNumber(entry[1], Number.NaN);
          const color = entry[2] == null ? "" : String(entry[2]).trim();
          if (name && Number.isFinite(value)) {
            out.push({ name, value, ...(color ? { color } : {}) });
          }
          return;
        }
        if (entry && typeof entry === "object") {
          const source = entry as Record<string, unknown>;
          const name = source.name == null ? "" : String(source.name).trim();
          const value = toFiniteNumber(source.value, Number.NaN);
          const color = source.color == null ? "" : String(source.color).trim();
          if (name && Number.isFinite(value)) {
            out.push({ name, value, ...(color ? { color } : {}) });
          }
        }
      });
      return;
    }
    if (raw && typeof raw === "object") {
      Object.entries(raw as Record<string, unknown>).forEach(([name, value]) => {
        const parsed = toFiniteNumber(value, Number.NaN);
        if (name.trim() && Number.isFinite(parsed)) {
          out.push({ name: name.trim(), value: parsed });
        }
      });
    }
  };

  if (input == null) return [];
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        const items: NamedValue[] = [];
        collect(parsed, items);
        return items;
      } catch {
        // 回退文本行解析
      }
    }
    const items: NamedValue[] = [];
    parseTextLines(trimmed).forEach((line) => {
      const parts = splitColumns(line);
      const name = parts[0] ?? "";
      const value = toFiniteNumber(parts[1], Number.NaN);
      const color = (parts[2] ?? "").trim();
      if (name && Number.isFinite(value)) {
        items.push({ name, value, ...(color ? { color } : {}) });
      }
    });
    return items;
  }
  const items: NamedValue[] = [];
  collect(input, items);
  return items;
}

export interface TreeNode {
  name: string;
  value?: number;
  children?: TreeNode[];
}

function normalizeTreeNode(raw: unknown): TreeNode | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Record<string, unknown>;
  const name = source.name == null ? "" : String(source.name).trim();
  if (!name) return null;
  const value = toFiniteNumber(source.value, Number.NaN);
  const childrenRaw = Array.isArray(source.children) ? source.children : [];
  const children = childrenRaw
    .map(normalizeTreeNode)
    .filter((item): item is TreeNode => Boolean(item));
  return {
    name,
    ...(Number.isFinite(value) ? { value } : {}),
    ...(children.length ? { children } : {}),
  };
}

/**
 * 解析层级数据（矩形树图 / 旭日图共用）。
 * JSON：`[{ name, value?, children? }]`；
 * 文本：每行 `路径|数值`，路径用 `/` 分隔层级，例如 `供暖/一次网|260`。
 */
export function parseHierarchy(input: unknown): TreeNode[] {
  if (input == null) return [];
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        const list = Array.isArray(parsed)
          ? parsed
          : Array.isArray((parsed as LooseObject)?.children)
            ? ((parsed as LooseObject).children as unknown[])
            : [parsed];
        return list
          .map(normalizeTreeNode)
          .filter((item): item is TreeNode => Boolean(item));
      } catch {
        // 回退文本行解析
      }
    }
    const roots: TreeNode[] = [];
    parseTextLines(trimmed).forEach((line) => {
      const separator = line.indexOf("|");
      if (separator < 0) return;
      const pathText = line.slice(0, separator).trim();
      const value = toFiniteNumber(line.slice(separator + 1), Number.NaN);
      if (!pathText || !Number.isFinite(value)) return;
      const segments = pathText
        .split("/")
        .map((segment) => segment.trim())
        .filter(Boolean);
      if (!segments.length) return;
      let level = roots;
      segments.forEach((segment, index) => {
        let node = level.find((item) => item.name === segment);
        if (!node) {
          node = { name: segment };
          level.push(node);
        }
        if (index === segments.length - 1) {
          node.value = value;
          return;
        }
        if (!node.children) node.children = [];
        level = node.children;
      });
    });
    return roots;
  }
  if (Array.isArray(input)) {
    return input
      .map(normalizeTreeNode)
      .filter((item): item is TreeNode => Boolean(item));
  }
  return [];
}

/** 解析矩阵：JSON 二维数组或每行 `值|值|…`（也兼容逗号分隔）。 */
export function parseMatrix(input: unknown): number[][] {
  const collectRow = (raw: unknown): number[] => {
    if (!Array.isArray(raw)) return [];
    return raw.map((cell) => toFiniteNumber(cell, 0));
  };
  if (input == null) return [];
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (Array.isArray(parsed)) return parsed.map(collectRow);
      } catch {
        // 回退文本解析
      }
    }
    return parseTextLines(trimmed).map((line) =>
      line
        .split(/[|,，\t]+/)
        .map((cell) => toFiniteNumber(cell, 0))
    );
  }
  if (Array.isArray(input)) return input.map(collectRow);
  return [];
}

export interface SankeyData {
  nodes: { name: string }[];
  links: { source: string; target: string; value: number }[];
}

/** 解析桑基图连线：文本每行 `源|目标|数值`，或 JSON `[{ source, target, value }]`。 */
export function parseSankey(input: unknown): SankeyData {
  const links: SankeyData["links"] = [];
  const pushLink = (sourceRaw: unknown, targetRaw: unknown, valueRaw: unknown) => {
    const source = sourceRaw == null ? "" : String(sourceRaw).trim();
    const target = targetRaw == null ? "" : String(targetRaw).trim();
    const value = toFiniteNumber(valueRaw, Number.NaN);
    if (!source || !target || source === target) return;
    if (!Number.isFinite(value) || value <= 0) return;
    links.push({ source, target, value });
  };
  const collect = (raw: unknown) => {
    if (!Array.isArray(raw)) return;
    raw.forEach((entry) => {
      if (Array.isArray(entry)) {
        pushLink(entry[0], entry[1], entry[2]);
        return;
      }
      if (entry && typeof entry === "object") {
        const source = entry as Record<string, unknown>;
        pushLink(source.source, source.target, source.value);
      }
    });
  };

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed) {
      if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
        try {
          const parsed = JSON.parse(trimmed) as unknown;
          collect(
            Array.isArray(parsed)
              ? parsed
              : (parsed as LooseObject)?.links ?? []
          );
        } catch {
          parseTextLines(trimmed).forEach((line) => {
            const parts = splitColumns(line);
            pushLink(parts[0], parts[1], parts[2]);
          });
        }
      } else {
        parseTextLines(trimmed).forEach((line) => {
          const parts = splitColumns(line);
          pushLink(parts[0], parts[1], parts[2]);
        });
      }
    }
  } else if (Array.isArray(input)) {
    collect(input);
  } else if (input && typeof input === "object") {
    collect((input as LooseObject).links ?? []);
  }

  const names: string[] = [];
  links.forEach((link) => {
    if (!names.includes(link.source)) names.push(link.source);
    if (!names.includes(link.target)) names.push(link.target);
  });
  return { nodes: names.map((name) => ({ name })), links };
}

export interface OhlcData {
  dates: string[];
  values: number[][];
}

/**
 * 解析 K 线数据。
 * 文本：每行 `日期,开盘,收盘,最低,最高`（也兼容 `|` 分隔）；
 * JSON：`[[date, open, close, low, high], ...]` 或 `{ date, open, close, low, high }`。
 */
export function parseOhlc(input: unknown): OhlcData {
  const dates: string[] = [];
  const values: number[][] = [];
  const pushRow = (dateRaw: unknown, numbers: unknown[]) => {
    const date = dateRaw == null ? "" : String(dateRaw).trim();
    if (!date) return;
    const parsed = numbers.map((value) => toFiniteNumber(value, Number.NaN));
    if (parsed.length < 4 || parsed.slice(0, 4).some((v) => !Number.isFinite(v))) {
      return;
    }
    dates.push(date);
    values.push(parsed.slice(0, 4));
  };
  const collect = (raw: unknown) => {
    if (!Array.isArray(raw)) return;
    raw.forEach((entry) => {
      if (Array.isArray(entry)) {
        pushRow(entry[0], entry.slice(1));
        return;
      }
      if (entry && typeof entry === "object") {
        const source = entry as Record<string, unknown>;
        pushRow(source.date ?? source.time ?? source.name, [
          source.open,
          source.close,
          source.low,
          source.high,
        ]);
      }
    });
  };

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed) {
      if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
        try {
          const parsed = JSON.parse(trimmed) as unknown;
          collect(
            Array.isArray(parsed)
              ? parsed
              : (parsed as LooseObject)?.data ?? []
          );
        } catch {
          parseTextLines(trimmed).forEach((line) => {
            const parts = splitColumns(line);
            pushRow(parts[0], parts.slice(1));
          });
        }
      } else {
        parseTextLines(trimmed).forEach((line) => {
          const parts = splitColumns(line);
          pushRow(parts[0], parts.slice(1));
        });
      }
    }
  } else if (Array.isArray(input)) {
    collect(input);
  } else if (input && typeof input === "object") {
    collect((input as LooseObject).data ?? []);
  }
  return { dates, values };
}

export interface ThemeRiverData {
  times: string[];
  categories: string[];
  data: [string, number, string][];
}

/**
 * 解析主题河流数据。
 * `categoriesInput`：分类名称（`|` / 逗号 / 换行分隔）；
 * `rowsInput`：每行 `时间|值1|值2|…`，值的顺序对应分类。
 */
export function parseThemeRiver(
  categoriesInput: unknown,
  rowsInput: unknown
): ThemeRiverData {
  const categories = parseLabelList(categoriesInput);
  const times: string[] = [];
  const rows: { time: string; values: number[] }[] = [];

  const collectRow = (timeRaw: unknown, numbers: unknown[]) => {
    const time = timeRaw == null ? "" : String(timeRaw).trim();
    if (!time) return;
    const values = numbers.map((value) => toFiniteNumber(value, Number.NaN));
    rows.push({ time, values });
    if (!times.includes(time)) times.push(time);
  };

  if (typeof rowsInput === "string") {
    const trimmed = rowsInput.trim();
    if (trimmed) {
      if (trimmed.startsWith("[")) {
        try {
          const parsed = JSON.parse(trimmed) as unknown;
          if (Array.isArray(parsed)) {
            parsed.forEach((entry) => {
              if (Array.isArray(entry)) collectRow(entry[0], entry.slice(1));
            });
          }
        } catch {
          parseTextLines(trimmed).forEach((line) => {
            const parts = splitColumns(line);
            collectRow(parts[0], parts.slice(1));
          });
        }
      } else {
        parseTextLines(trimmed).forEach((line) => {
          const parts = splitColumns(line);
          collectRow(parts[0], parts.slice(1));
        });
      }
    }
  } else if (Array.isArray(rowsInput)) {
    rowsInput.forEach((entry) => {
      if (Array.isArray(entry)) collectRow(entry[0], entry.slice(1));
    });
  }

  const maxColumns = rows.reduce(
    (max, row) => Math.max(max, row.values.length),
    0
  );
  const names = categories.length
    ? categories
    : Array.from({ length: maxColumns }, (_, index) => `S${index + 1}`);

  const data: [string, number, string][] = [];
  rows.forEach((row) => {
    names.forEach((name, index) => {
      const value = row.values[index];
      if (value !== undefined && Number.isFinite(value)) {
        data.push([row.time, value, name]);
      }
    });
  });
  return { times, categories: names, data };
}

export interface SeriesRowDataset {
  xLabels: string[];
  series: { name: string; values: (number | null)[] }[];
}

/**
 * 解析多系列时序数据（折线图）。
 * `categoriesInput`：系列名称（`|` / 逗号 / 换行分隔）；
 * `rowsInput`：每行 `时间|值1|值2…`，值的顺序对应系列。
 */
export function parseSeriesRows(
  categoriesInput: unknown,
  rowsInput: unknown
): SeriesRowDataset {
  const categories = parseLabelList(categoriesInput);
  const rows: { time: string; values: number[] }[] = [];

  const collectRow = (timeRaw: unknown, numbers: unknown[]) => {
    const time = timeRaw == null ? "" : String(timeRaw).trim();
    if (!time) return;
    const values = numbers.map((value) => toFiniteNumber(value, Number.NaN));
    rows.push({ time, values });
  };

  if (typeof rowsInput === "string") {
    const trimmed = rowsInput.trim();
    if (trimmed) {
      if (trimmed.startsWith("[")) {
        try {
          const parsed = JSON.parse(trimmed) as unknown;
          if (Array.isArray(parsed)) {
            parsed.forEach((entry) => {
              if (Array.isArray(entry)) collectRow(entry[0], entry.slice(1));
            });
          }
        } catch {
          parseTextLines(trimmed).forEach((line) => {
            const parts = splitColumns(line);
            collectRow(parts[0], parts.slice(1));
          });
        }
      } else {
        parseTextLines(trimmed).forEach((line) => {
          const parts = splitColumns(line);
          collectRow(parts[0], parts.slice(1));
        });
      }
    }
  } else if (Array.isArray(rowsInput)) {
    rowsInput.forEach((entry) => {
      if (Array.isArray(entry)) collectRow(entry[0], entry.slice(1));
    });
  }

  const maxColumns = rows.reduce(
    (max, row) => Math.max(max, row.values.length),
    categories.length
  );
  const names = Array.from(
    { length: maxColumns },
    (_, index) => categories[index] ?? `S${index + 1}`
  );
  return {
    xLabels: rows.map((row) => row.time),
    series: names.map((name, index) => ({
      name,
      values: rows.map((row) => {
        const value = row.values[index];
        return value !== undefined && Number.isFinite(value) ? value : null;
      }),
    })),
  };
}
