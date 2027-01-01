import type { Node, NodeMetadata } from "@antv/x6";
import { describe, expect, it, vi } from "vitest";
import { AttributeType } from "/@/components/attrs/core/types";
import type { ComponentRenderProps } from "/@/plugin/ComponentPlugin";
import { definePlugin } from "/@/plugin/definePlugin";
import type { IPlugin, PluginContext } from "/@/plugin/types";
import { CommonComponentPlugin } from "/@/plugin/CommonComponentPlugin";

class DemoPlugin extends CommonComponentPlugin<{ title: string }> {
  id = "demo";
  name = "示例组件";
  icon = "/demo.svg";
  group = "测试分组";
  fields = [
    {
      key: "title",
      label: "标题",
      type: AttributeType.TextInput,
      defaultValue: "Hello",
    },
  ];

  render({ values }: ComponentRenderProps<{ title: string }>) {
    return values.title;
  }
}

class CustomDisplayPlugin extends DemoPlugin {
  protected buildDisplayMetaData(realMetaData: NodeMetadata): NodeMetadata {
    const meta = super.buildDisplayMetaData(realMetaData);
    return {
      ...meta,
      width: 48,
      height: 48,
      data: {
        ...meta.data,
        name: "自定义展示名称",
      },
    };
  }
}

describe("ComponentPlugin", () => {
  it("根据 icon 生成默认展示元数据，并保留可继承的定制入口", () => {
    const plugin = new DemoPlugin();

    expect(plugin.shape).toBe("shape-demo");
    expect(plugin.realMetaData.width).toBe(160);
    // 所有组件统一注入基础样式字段，默认值不改变组件原有外观
    expect(plugin.realMetaData.data?.values).toEqual({
      baseFill: "transparent",
      baseStroke: "transparent",
      baseStrokeWidth: 1,
      baseStrokeStyle: "solid",
      baseRadius: 0,
      baseOpacity: 100,
      baseShadow: false,
      baseShadowColor: "#00000059",
      baseShadowBlur: 12,
      baseShadowX: 0,
      baseShadowY: 4,
      title: "Hello",
    });

    const imageAttrs = plugin.displayMetaData.attrs as {
      image?: { xlinkHref?: string };
    };
    expect(plugin.displayMetaData.shape).toBe("image");
    expect(imageAttrs.image?.xlinkHref).toBe("/demo.svg");
    expect(plugin.displayMetaData.data?.name).toBe("示例组件");
    expect(plugin.displayMetaData.data?.realMetaData).toBe(
      plugin.realMetaData
    );

    const customDisplay = new CustomDisplayPlugin();
    expect(customDisplay.displayMetaData.width).toBe(48);
    expect(customDisplay.displayMetaData.data?.name).toBe("自定义展示名称");
    const customImageAttrs = customDisplay.displayMetaData.attrs as {
      image?: { xlinkHref?: string };
    };
    expect(customImageAttrs.image?.xlinkHref).toBe("/demo.svg");
  });

  it("声明属性字段并完成插件规范化", () => {
    const demo = new DemoPlugin();
    const plugin = definePlugin(demo);

    expect(plugin.fields).toBe(demo.fields);
    expect(plugin.info.name).toBe("示例组件");
    expect(plugin.displayMetaData?.shape).toBe("image");
    expect(plugin.displayMetaData?.data?.realMetaData).toBe(
      plugin.realMetaData
    );
  });

  it("注册 shape 时通过运行时宿主挂载组件并注入基础填充色", () => {
    const plugin = new DemoPlugin();
    const registerReactShape = vi.fn();
    plugin.register({ registerReactShape } as unknown as PluginContext);

    const config = registerReactShape.mock.calls[0]?.[0] as {
      shape: string;
      component: (props: {
        node: Node;
        graph: unknown;
      }) => unknown;
    };
    expect(config.shape).toBe("shape-demo");
    expect(config.component({ node: {} as Node, graph: undefined })).toBeTruthy();

    const node = {
      id: "node-1",
      data: { values: {} },
    } as unknown as Node;
    const element = config.component({ node, graph: undefined }) as {
      props?: { node?: Node; plugin?: unknown };
    };
    expect(element.props?.node).toBe(node);
    expect(element.props?.plugin).toBe(plugin);

    const values = plugin.realMetaData.data?.values as Record<string, unknown>;
    expect(values.baseFill).toBe("transparent");
    expect(values.title).toBe("Hello");
    expect(plugin.getResolvedFields().map((field) => field.key)).toEqual([
      "baseFill",
      "baseStroke",
      "baseStrokeWidth",
      "baseStrokeStyle",
      "baseRadius",
      "baseOpacity",
      "baseShadow",
      "baseShadowColor",
      "baseShadowBlur",
      "baseShadowX",
      "baseShadowY",
      "title",
    ]);
  });

  it("暴露稳定的属性类型枚举值", () => {
    expect(AttributeType.TextInput).toBe("textInput");
    expect(AttributeType.IndicatorLight).toBe("indicatorlight");
  });

  it("透传 order 与 groupOrder 供组件栏排序", () => {
    class OrderedPlugin extends DemoPlugin {
      order = 2;
      groupOrder = 120;
      id = "demo-ordered";
    }
    const plugin = definePlugin(new OrderedPlugin());

    expect(plugin.info.order).toBe(2);
    expect(plugin.info.groupOrder).toBe(120);
  });

  it("registered 为 false 时跳过 shape 注册", () => {
    class DisabledPlugin extends DemoPlugin {
      registered = false;
    }
    const plugin = new DisabledPlugin();
    const registerReactShape = vi.fn();
    plugin.register({ registerReactShape } as unknown as PluginContext);

    expect(registerReactShape).not.toHaveBeenCalled();
    expect(new DemoPlugin().registered).toBe(true);
    expect(new DemoPlugin().visible).toBe(true);
  });

  it("基础图形继承统一注册能力，但保持 X6 原生 shape", () => {
    class DemoBasic extends CommonComponentPlugin {
      id = "shape-demo-basic";
      name = "基础示例";
      icon = "/basic.svg";
      nodeShape = "rect";
    }
    const plugin = new DemoBasic();
    const registerReactShape = vi.fn();
    plugin.register({
      registerReactShape,
    } as unknown as PluginContext);

    expect(plugin.realMetaData.shape).toBe("rect");
    expect(plugin.realMetaData.data).toEqual({ editable: true });
    expect(plugin.displayMetaData.shape).toBe("image");
    expect(registerReactShape).not.toHaveBeenCalled();
  });
});
