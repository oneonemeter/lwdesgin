/** 根据背景色计算反色，供文本编辑工具使用。 */
export function colorReverse(hexColor: string): string {
  if (!hexColor) return "#000000";
  const hex = hexColor.replace("#", "").slice(0, 6);
  if (hex.length < 6) return "#000000";
  const r = 255 - parseInt(hex.slice(0, 2), 16);
  const g = 255 - parseInt(hex.slice(2, 4), 16);
  const b = 255 - parseInt(hex.slice(4, 6), 16);
  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
