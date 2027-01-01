import { useEffect, useMemo, useState } from "react";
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
    // 原生 X6 图形没有 React 外壳，基础填充色直接写入 body.fill
    if (
      key === "baseFill" &&
      typeof value === "string" &&
      typeof cell.attr === "function" &&
      !cell.shape.startsWith("shape-")
    ) {
      cell.attr("body/fill", value);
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

  return (
    <X6CellContext.Provider value={cell}>
      <AttributePanel
        fields={fields}
        values={values}
        onChange={handleChange}
        renderers={mergedRenderers}
      />
    </X6CellContext.Provider>
  );
}

export default X6AttributePanel;
