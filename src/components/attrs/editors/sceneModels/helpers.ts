import type {
  Viewport3DModelItem,
  Viewport3DModelType,
} from "/@/interface/viewport3d";
import { translate } from "/@/utils/translate";

/** 模型类型筛选值：all 表示不筛选 */
export type ModelTypeFilter = "all" | Viewport3DModelType;

export interface IndexedModelEntry {
  model: Viewport3DModelItem;
  /** 在完整模型列表中的序号（从 0 开始） */
  index: number;
}

/** 模型显示名称：未命名时回退为“模型 N” */
export function modelDisplayName(
  model: Viewport3DModelItem,
  index: number
): string {
  return model.name || translate("viewport3d.model.unnamed", { index: index + 1 });
}

/** 新增模型时生成不重复的默认名称，例如“冷水机组 1”“冷水机组 2” */
export function nextDefaultModelName(
  base: string,
  models: Viewport3DModelItem[]
): string {
  const used = new Set(models.map((model) => model.name.trim()));
  let seq = models.length + 1;
  while (used.has(`${base} ${seq}`)) seq += 1;
  return `${base} ${seq}`;
}

/** 按关键词与类型筛选模型，保留原始序号 */
export function filterIndexedModels(
  models: Viewport3DModelItem[],
  query: string,
  typeFilter: ModelTypeFilter
): IndexedModelEntry[] {
  const keyword = query.trim().toLowerCase();
  const result: IndexedModelEntry[] = [];
  models.forEach((model, index) => {
    if (typeFilter !== "all" && model.type !== typeFilter) return;
    if (keyword) {
      const name = modelDisplayName(model, index).toLowerCase();
      if (!name.includes(keyword)) return;
    }
    result.push({ model, index });
  });
  return result;
}
