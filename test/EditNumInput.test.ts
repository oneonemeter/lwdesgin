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
    expect(values.numValue).toBe("");
  });

  it("移除自带填充色字段，填充统一由基础样式 baseFill 控制", () => {
    const plugin = new EditNumInput();
    const fields = plugin.getResolvedFields();
    const keys = fields.map((field) => field.key);
    // 旧 background 字段（默认 #ffffff）铺满节点会遮住基础填充色，已移除
    expect(keys).not.toContain("background");

    const values = createComponentValues(fields);
    expect(values.background).toBeUndefined();
    // 基础填充色默认透明，不改变组件原有外观
    expect(values.baseFill).toBe("transparent");
  });
});
