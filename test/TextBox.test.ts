import { describe, expect, it } from "vitest";
import { TextBox } from "/@/plugins/form/textbox";
import { createComponentValues } from "/@/components/attrs/schema/values";

describe("文本框组件", () => {
  it("移除旧边框/填充/背景字段，外观统一由基础样式控制", () => {
    const plugin = new TextBox();
    const fields = plugin.getResolvedFields();
    const keys = fields.map((field) => field.key);
    // 旧 border/fill/background 与基础样式 baseStroke/baseFill 语义重复，已移除
    expect(keys).not.toContain("border");
    expect(keys).not.toContain("fill");
    expect(keys).not.toContain("background");

    const values = createComponentValues(fields);
    expect(values.baseFill).toBe("transparent");
    expect(values.baseStroke).toBe("transparent");
    expect(values.textValue).toBeDefined();
  });

  it("保留文本内容、字体与对齐等数据属性", () => {
    const plugin = new TextBox();
    const keys = plugin.getResolvedFields().map((field) => field.key);
    for (const key of [
      "disabled",
      "fontSize",
      "textValue",
      "content",
      "color",
      "fontFamily",
      "fontWeight",
      "align",
    ]) {
      expect(keys).toContain(key);
    }
  });
});
