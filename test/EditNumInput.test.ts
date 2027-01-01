import { describe, expect, it } from "vitest";
import { EditNumInput } from "/@/plugins/form/editNumInput";
import { createComponentValues } from "/@/components/attrs/schema/values";

describe("数字输入组件", () => {
  it("移除旧边框/无填充字段，边框与圆角由基础样式控制且保留默认外观", () => {
    const plugin = new EditNumInput();
    const fields = plugin.getResolvedFields();
    const keys = fields.map((field) => field.key);
    expect(keys).not.toContain("border");
    expect(keys).not.toContain("fill");
    expect(keys).toContain("baseStroke");
    expect(keys).toContain("baseRadius");

    const values = createComponentValues(fields);
    expect(values.baseStroke).toBe("#000000");
    expect(values.baseRadius).toBe(6);
    expect(values.background).toBe("#ffffff");
    expect(values.numValue).toBe("");
  });
});
