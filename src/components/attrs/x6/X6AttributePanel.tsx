import { useEffect, useMemo, useRef, useState } from "react";
import type { Cell } from "@antv/x6";
import {
  AttributePanel,
  AttributeType,
  type AttributeFieldDefinition,
  type AttributeFieldRenderer,
  type AttributeValues,
} from "../core";
import {
  ArrTableAttrEditor,
  ImageAttrEditor,
  ImageListAttrEditor,
  IndicatorLightAttrEditor,
  ItemColorsAttrEditor,
  LegendAttrEditor,
  SceneModelsAttrEditor,
  StringArrayAttrEditor,
} from "../editors";
import {
  createComponentValues,
  ensureComponentValues,
} from "../schema/values";
import { X6CellContext } from "./X6CellContext";
import {
  BASE_RADIUS_KEY,
  BASE_STYLE_KEYS,
  applyNativeBaseStyle,
  isBaseStyleKey,
} from "../schema/baseStyle";

export interface X6AttributePanelProps {
  /** 当前选中的 X6 节点/边 */
  cell: Cell;
  /** 组件属性 schema 字段（由组件注册表或外部插件提供） */
  fields: AttributeFieldDefinition[];
  /** 额外的复杂字段渲染器，会覆盖内置 renderer */
  renderers?: Record<string, AttributeFieldRenderer>;
}

/**
 * X6 节点属性面板的通用适配器（所有组件共用）。
 *
 * node.data.values 直接保存纯值/领域对象，不再有 attrType/labelName/value 包装。
 */
export function X6AttributePanel({
  cell,
  fields,
  renderers,
}: X6AttributePanelProps) {
  const [values, setValues] = useState<AttributeValues>(() => ({
    ...createComponentValues(fields),
    ...((cell.data?.values as AttributeValues | undefined) ?? {}),
  }));

  useEffect(() => {
    const sync = () => {
      if (!cell.data) return;
      const next = ensureComponentValues(fields, cell.data);
      setValues({ ...next });
    };
    sync();
    cell.on("change:data", sync);
    return () => {
      cell.off("change:data", sync);
    };
  }, [cell, fields]);

  // 原生 X6 图形没有 React 外壳，挂载时把已保存的非默认基础样式写入 SVG attrs
  const appliedCellRef = useRef<Cell | null>(null);
  useEffect(() => {
    if (cell.shape.startsWith("shape-")) return;
    if (appliedCellRef.current === cell) return;
    appliedCellRef.current = cell;
    const current = {
      ...createComponentValues(fields),
      ...((cell.data?.values as AttributeValues | undefined) ?? {}),
    };
    applyNativeBaseStyle(cell, current, { onlyNonDefault: true });
  }, [cell, fields]);

  // 自定义数据 JSON 等外部修改基础样式时，同样同步回原生图形的 SVG attrs
  const prevBaseRef = useRef<{ cell: Cell; values: AttributeValues } | null>(null);
  useEffect(() => {
    if (cell.shape.startsWith("shape-")) return;
    const prev = prevBaseRef.current;
    prevBaseRef.current = { cell, values };
    if (!prev || prev.cell !== cell) return;
    const changed = BASE_STYLE_KEYS.filter((key) => values[key] !== prev.values[key]);
    if (!changed.length) return;
    applyNativeBaseStyle(cell, values, { onlyNonDefault: true, forceKeys: changed });
  }, [cell, values]);

  const handleChange = (
    key: string,
    value: unknown,
    nextValues: AttributeValues
  ) => {
    if (!cell.data) {
      cell.data = {};
    }
    const current = cell.data.values ?? {};
    const values = { ...current, ...nextValues, [key]: value };
    if (cell.replaceData) {
      cell.replaceData({ ...cell.data, values });
    } else if (cell.setData) {
      cell.setData({ values });
    }
    // 原生 X6 图形没有 React 外壳，基础样式直接映射到 SVG attrs
    if (isBaseStyleKey(key) && !cell.shape.startsWith("shape-")) {
      applyNativeBaseStyle(cell, values, { onlyNonDefault: true, forceKeys: [key] });
    }
    ensureComponentValues(fields, cell.data);
    setValues(values);
  };

  const mergedRenderers = useMemo<Record<string, AttributeFieldRenderer>>(
    () => ({
      [AttributeType.Legend]: LegendAttrEditor,
      [AttributeType.ArrTable]: ArrTableAttrEditor,
      [AttributeType.Image]: ImageAttrEditor,
      [AttributeType.ImageList]: ImageListAttrEditor,
      [AttributeType.IndicatorLight]: IndicatorLightAttrEditor,
      [AttributeType.ItemColors]: ItemColorsAttrEditor,
      [AttributeType.StringArray]: StringArrayAttrEditor,
      [AttributeType.SceneModels]: SceneModelsAttrEditor,
      ...(renderers ?? {}),
    }),
    [renderers]
  );

  // 原生非矩形图形不支持圆角，面板不展示该字段
  const visibleFields = useMemo(() => {
    if (cell.shape.startsWith("shape-") || cell.shape === "rect") return fields;
    return fields.filter((field) => field.key !== BASE_RADIUS_KEY);
  }, [cell.shape, fields]);

  return (
    <X6CellContext.Provider value={cell}>
      <AttributePanel
        fields={visibleFields}
        values={values}
        onChange={handleChange}
        renderers={mergedRenderers}
      />
    </X6CellContext.Provider>
  );
}

export default X6AttributePanel;
