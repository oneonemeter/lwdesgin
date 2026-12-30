import path from "node:path";
import type { Plugin } from "vite";
import { describe, expect, it } from "vitest";
import { lwDesignAutoPlugins } from "/@/plugin/viteAutoPlugins";

const HTML = "<!doctype html><html><head></head><body></body></html>";

function virtualCode(plugin: Plugin, root: string) {
  (
    plugin.configResolved as unknown as (config: { root: string }) => void
  )({ root });

  const transformIndexHtml = plugin.transformIndexHtml as unknown as {
    handler: (html: string) => {
      tags?: Array<{ attrs?: Record<string, string>; children?: string }>;
    };
  };
  const result = transformIndexHtml.handler(HTML);
  const script = result.tags?.[0];
  const virtualId = /virtual:lwdesgin-auto-plugins:\d+/.exec(
    script?.children ?? ""
  )?.[0];

  const resolveId = plugin.resolveId as unknown as (
    id: string
  ) => string | undefined;
  const resolvedId = resolveId(virtualId as string);
  const load = plugin.load as unknown as (id: string) => string | undefined;

  return {
    script,
    code: load(resolvedId as string) ?? "",
  };
}

describe("lwDesignAutoPlugins", () => {
  it("支持多个文件夹并生成扫描虚拟模块", () => {
    const plugin = lwDesignAutoPlugins({
      folders: ["./src/components", "./src/widgets"],
    });
    const { script, code } = virtualCode(plugin, path.resolve(process.cwd()));

    expect(script?.attrs?.type).toBe("module");
    expect(code).toContain("./src/components/**/*.{tsx,ts,jsx,js}");
    expect(code).toContain("./src/widgets/**/*.{tsx,ts,jsx,js}");
    expect(code).toContain("import.meta.glob");
  });

  it("未指定 folders 时默认扫描 plugins 目录", () => {
    const plugin = lwDesignAutoPlugins();
    const { code } = virtualCode(plugin, path.resolve(process.cwd()));

    expect(code).toContain("./plugins/**/*.{tsx,ts,jsx,js}");
    expect(code).toContain("./src/plugins/**/*.{tsx,ts,jsx,js}");
  });
});
