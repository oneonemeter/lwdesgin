/**
 * 内置分组排序配置：
 * - key 对应 src/plugins 下的目录名，以及语言包 `plugins.<key>` 名称；
 * - order 为分组 groupOrder，使用内置区间 10-100：
 *   basic=10、form=11、chart=12、screen=13、3d=30；
 * - 第三方分组 groupOrder 从 0 填写，实际值为 101 + groupOrder（默认 101），
 *   因此默认排在这些内置分组之后。
 */
/** 内置分组 key 列表：同时可作为 setHiddenGroups / setGroupHidden 的入参 */
export const BUILTIN_GROUP_KEYS = [
  "basic",
  "form",
  "chart",
  "screen",
  "3d",
] as const;

export type BuiltinGroupKey = (typeof BUILTIN_GROUP_KEYS)[number];

export const BUILTIN_GROUP_ORDER: ReadonlyArray<{
  key: BuiltinGroupKey;
  order: number;
}> = [
  { key: "basic", order: 10 },
  { key: "form", order: 11 },
  { key: "chart", order: 12 },
  { key: "screen", order: 13 },
  { key: "3d", order: 30 },
];
