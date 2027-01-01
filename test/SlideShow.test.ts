import { describe, expect, it } from "vitest";
import { SlideShow } from "/@/plugins/form/slideshow";
import { createComponentValues } from "/@/components/attrs/schema/values";
import { AttributeType } from "/@/components/attrs/core";

describe("轮播图组件", () => {
  it("默认不包含轮播图片", () => {
    const plugin = new SlideShow();
    const fields = plugin.getResolvedFields();
    const fileList = fields.find((field) => field.key === "fileList");
    expect(fileList?.type).toBe(AttributeType.ImageList);
    expect(fileList?.defaultValue).toEqual([]);
    expect(createComponentValues(fields).fileList).toEqual([]);
  });
});
