import { afterEach, describe, expect, it } from "vitest";
import {
  DESIGNER_DARK_BG,
  DESIGNER_LIGHT_BG,
  resolveDesignerBackground,
  setDesignerTheme,
  subscribeDesignerTheme,
} from "/@/components/editor/graph/designerTheme";

function setDocumentTheme(theme?: "dark" | "light") {
  (globalThis as unknown as { document?: unknown }).document = {
    documentElement: { dataset: theme ? { lwTheme: theme } : {} },
  };
}

afterEach(() => {
  delete (globalThis as unknown as { document?: unknown }).document;
});

describe("设计画布皮肤背景", () => {
  it("暗色皮肤下默认浅色底解析为深色底", () => {
    setDocumentTheme("dark");
    expect(resolveDesignerBackground({ color: DESIGNER_LIGHT_BG }).color).toBe(
      DESIGNER_DARK_BG
    );
    expect(resolveDesignerBackground({ opacity: 1 }).color).toBe(
      DESIGNER_DARK_BG
    );
  });

  it("暗色皮肤下保留用户自定义背景色与背景图", () => {
    setDocumentTheme("dark");
    const resolved = resolveDesignerBackground({
      color: "#123456",
      image: "https://example.com/bg.png",
    });
    expect(resolved.color).toBe("#123456");
    expect(resolved.image).toBe("https://example.com/bg.png");
  });

  it("亮色皮肤下恢复默认浅色底", () => {
    setDocumentTheme("light");
    expect(resolveDesignerBackground({ color: DESIGNER_LIGHT_BG }).color).toBe(
      DESIGNER_LIGHT_BG
    );
    expect(resolveDesignerBackground({}).color).toBe(DESIGNER_LIGHT_BG);
  });

  it("切换皮肤时通知订阅者", () => {
    setDocumentTheme("light");
    const seen: string[] = [];
    const unsubscribe = subscribeDesignerTheme(() => {
      seen.push(
        String(
          (globalThis as unknown as { document: { documentElement: { dataset: { lwTheme?: string } } } })
            .document.documentElement.dataset.lwTheme
        )
      );
    });
    setDesignerTheme("dark");
    unsubscribe();
    setDesignerTheme("light");
    expect(seen).toEqual(["dark"]);
  });
});
