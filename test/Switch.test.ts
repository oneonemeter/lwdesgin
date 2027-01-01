import { describe, expect, it } from "vitest";
import { Onoff } from "/@/plugins/form/switch";
import { createComponentValues } from "/@/components/attrs/schema/values";
import { AttributeType } from "/@/components/attrs/core";
import { translate } from "/@/utils/translate";

describe("开关组件", () => {
  it("提供开/关文字与显示文字属性，默认显示开和关", () => {
    const plugin = new Onoff();
    const fields = plugin.getResolvedFields();
    const checkedText = fields.find((field) => field.key === "checkedText");
    const uncheckedText = fields.find((field) => field.key === "uncheckedText");
    const showText = fields.find((field) => field.key === "showText");

    expect(checkedText?.type).toBe(AttributeType.TextInput);
    expect(uncheckedText?.type).toBe(AttributeType.TextInput);
    expect(showText?.type).toBe(AttributeType.Switch);

    const values = createComponentValues(fields);
    expect(values.checkedText).toBe(translate("form.switch.on"));
    expect(values.uncheckedText).toBe(translate("form.switch.off"));
    expect(values.showText).toBe(true);
    expect(values.checked).toBe(false);
  });
});
