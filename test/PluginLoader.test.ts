import { describe, expect, it, vi } from "vitest";
import { PluginLoader } from "/@/plugin/loader";
import { pluginManager } from "/@/plugin/manager";

vi.mock("@antv/x6", () => ({ Graph: class {} }));
vi.mock("@antv/x6-react-shape", () => ({ register: vi.fn() }));

describe("PluginLoader manifest", () => {
  it("读取清单顶层 groupOrder 并设置为全局分组顺序", async () => {
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        groupOrder: ["第三方B", "第三方A"],
        plugins: [],
      }),
    }));
    vi.stubGlobal("fetch", fetchSpy);

    const loader = new PluginLoader();
    const loaded = await loader.loadFromManifest(
      "https://example.com/ext-plugins/",
      "manifest.json"
    );

    expect(loaded).toEqual([]);
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://example.com/ext-plugins/manifest.json"
    );
    expect(pluginManager.getGroupOrder()).toEqual(["第三方B", "第三方A"]);

    pluginManager.setGroupOrder([]);
    vi.unstubAllGlobals();
  });
});
