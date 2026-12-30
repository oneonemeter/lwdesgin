/** 将字体选项 key 映射为 ECharts / CSS 可识别的字体名称。 */
const fontFamilyMap: Record<string, string> = {
  "form.textbox.font.simsun": "SimSun",
  "form.textbox.font.simhei": "SimHei",
  "form.textbox.font.microsoftYaHei": "Microsoft YaHei",
  "form.textbox.font.microsoftJhengHei": "Microsoft JhengHei",
  "form.textbox.font.nsimsun": "NSimSun",
  "form.textbox.font.dfkaiSB": "DFKai-SB",
  "form.textbox.font.fangsong": "FangSong",
  "form.textbox.font.kaiti": "KaiTi",
};

export function getFontFamily(name?: unknown): string {
  return typeof name === "string" ? fontFamilyMap[name] ?? "" : "";
}
