import { Graph, Node } from "@antv/x6";
import { Stencil } from "@antv/x6";
import { translate } from "/@/utils/translate";
import EditorGraph from "../components/editor/graph";
import { defaultPorts } from "./ports";
import { getBytes } from "../utils";
import { pluginManager } from "/@/plugin/manager";
import { pluginLoader } from "/@/plugin/loader";
import type { IPlugin } from "/@/plugin/types";
import { BUILTIN_GROUP_ORDER } from "./builtinGroups";
import { handleViewport3DDrop } from "./3d/viewport3d/drop";

type StencilGroup = {
    name: string;
    title: string;
    graphHeight: number;
};

/**
 * 自动扫描内置组件目录：新增插件文件即可被加载，不再维护手写注册清单。
 *
 * 分组按目录顺序扫描，组件文件通过 `registered` / `visible` 自行控制
 * 是否注册以及是否出现在组件库中。
 */
const builtinModules = import.meta.glob(
  ["./**/index.{ts,tsx}", "!./index.{ts,tsx}"],
  { eager: true }
);
const builtinGroupOrder: readonly string[] = BUILTIN_GROUP_ORDER.map(
  (item) => item.key
);
const moduleGroupOrder = (key: string) => {
  const group = key.slice(2).split("/")[0];
  const index = builtinGroupOrder.indexOf(group);
  return index === -1 ? builtinGroupOrder.length : index;
};
const sortedBuiltinModules = Object.fromEntries(
  Object.entries(builtinModules).sort(
    ([left], [right]) =>
      moduleGroupOrder(left) - moduleGroupOrder(right) ||
      left.localeCompare(right)
  )
);

let builtinLoaded = false;
let builtinPluginIds: string[] = [];

/**
 * 把内置分组 groupOrder 同步到内置组件实例与 info 上，保证组件声明值与实际分组排序一致。
 */
function applyBuiltinGroupOrder(plugins: IPlugin[]) {
  const orderByGroupName = new Map(
    BUILTIN_GROUP_ORDER.map(({ key, order }) => [
      translate(`plugins.${key}`),
      order,
    ])
  );
  plugins.forEach((plugin) => {
    const groupOrder = orderByGroupName.get(plugin.info.group);
    if (groupOrder === undefined) return;
    plugin.info.groupOrder = groupOrder;
    (plugin as IPlugin & { groupOrder?: number }).groupOrder = groupOrder;
  });
}

function ensureBuiltinPlugins() {
  // 内置分组 groupOrder：basic=10、form=11、chart=12、3d=30；
  // 第三方分组默认 101，因此默认排在内置分组之后。
  BUILTIN_GROUP_ORDER.forEach(({ key, order }) => {
    pluginManager.defineGroup({
      name: translate(`plugins.${key}`),
      order,
    });
  });

  const builtinsAlive =
    builtinLoaded &&
    builtinPluginIds.every((id) => pluginManager.get(id));

  if (!builtinsAlive) {
    const loaded = pluginLoader.loadFromModules(sortedBuiltinModules, {
      builtin: true,
    });
    builtinPluginIds = loaded
      .filter((plugin) => pluginManager.get(plugin.info.id as string))
      .map((plugin) => plugin.info.id as string);
    builtinLoaded = true;
  }
  applyBuiltinGroupOrder(
    builtinPluginIds
      .map((id) => pluginManager.get(id))
      .filter((plugin): plugin is IPlugin => Boolean(plugin))
  );
  pluginManager.ensureShapesRegistered();
}

/**
 * 切换语言后重新实例化内置组件，让组件名称与属性字段按新语言重新计算。
 * 插件 id / shape 名保持不变，已有画布节点仍可正常渲染。
 */
function reloadBuiltinPlugins() {
  builtinPluginIds.forEach((id) => pluginManager.unregister(id));
  builtinPluginIds = [];
  builtinLoaded = false;
  ensureBuiltinPlugins();
}

export { reloadBuiltinPlugins };

/**
 * 组件库（Stencil）封装：从 PluginManager 读取分组并渲染可拖拽节点。
 */
class StencilEx {
  private options: LooseObject;
  public stencil: Stencil | null = null;
  public setState: (state?: unknown) => void = () => {};
  private graph: Graph | null = null;
  private unsubscribe: (() => void) | null = null;
  private reloadTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.options = {
      title: translate("plugins.compList"),
      placeholder: translate("plugins.search"),
      stencilGraphWidth: 260,
      collapsable: true,
      layoutOptions: {
        columns: 4,
        columnWidth: 56,
        rowHeight: 64,
      },
      getDragNode: (...args) => {
        const [node] = args;
        const metadata = { ...(node.data?.realMetaData || {}) };
        metadata.data = { ...(metadata.data || {}), cellName: node.data.name };
        metadata.ports = metadata?.ports || defaultPorts;
        return EditorGraph.graph.createNode(metadata);
      },
      // 拖拽 3D 模型组件落在 3D 视口节点内时，直接把它添加为视口内模型，
      // 不再创建独立的画布节点（handleViewport3DDrop 返回 true 表示已消费该拖放）。
      validateNode: (droppingNode, { targetGraph }) =>
        !handleViewport3DDrop(targetGraph, droppingNode),
      search: (cell, keyword) => {
        if (keyword) {
          return Boolean(cell.data?.name?.includes(keyword));
        }
        return true;
      },
      notFoundText: translate("plugins.notFoundText"),
    };
  }

  /**
   * 加载内置插件（只走 PluginManager 一份清单）。
   */
  async register() {
    ensureBuiltinPlugins();
  }

  /**
   * 仅确保 shape 已注册，供运行时 Viewer 使用，避免再实例化一遍。
   */
  static async registerShapes() {
    ensureBuiltinPlugins();
  }

  load(graph: Graph): Element {
    this.graph = graph;
    this.options.target = graph;
    // 切换语言后刷新组件库标题、搜索框与空状态文案
    this.options.title = translate("plugins.compList");
    this.options.placeholder = translate("plugins.search");
    this.options.notFoundText = translate("plugins.notFoundText");
    this.options.groups = this.getGroups();
    this.stencil = new Stencil(this.options);
    this.loadPlugins(graph);
    this.subscribeChanges();
    return this.stencil.container;
  }

  /**
   * 插件列表、分组排序或隐藏内置组件等状态变化后刷新组件库。
   * 用 setTimeout 合并同一次批量加载中的多次变更。
   */
  private subscribeChanges() {
    if (this.unsubscribe) return;
    this.unsubscribe = pluginManager.onChange(() => {
      if (this.reloadTimer) clearTimeout(this.reloadTimer);
      this.reloadTimer = setTimeout(() => {
        this.reloadTimer = null;
        if (this.stencil && this.graph) {
          this.reload(this.graph);
        }
      }, 0);
    });
  }

  /** 释放组件库及插件监听 */
  dispose() {
    if (this.reloadTimer) clearTimeout(this.reloadTimer);
    this.reloadTimer = null;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.stencil?.dispose?.();
    this.stencil = null;
    this.graph = null;
  }

  /**
   * 插件列表变化后刷新组件库。
   */
  reload(graph: Graph) {
    if (!this.stencil) {
      return this.load(graph);
    }
    const parent = this.stencil.container.parentElement;
    this.stencil.dispose?.();
    const el = this.load(graph);
    parent?.appendChild(el);
    return el;
  }

    private getGroups(): StencilGroup[] {
        const group: StencilGroup[] = [];
    for (const { name, title, plugins } of pluginManager.getSortedGroups()) {
      const size = plugins.length;
      const rows = Math.floor(size / 4) + (size % 4 > 0 ? 1 : 0);
      group.push({
        name,
        title: title || name,
        graphHeight: rows * 64 + 30,
      });
    }
    return group;
  }

  private loadPlugins(graph: Graph) {
    for (const { name: groupName, plugins } of pluginManager.getSortedGroups()) {
      const nodes: Node[] = [];
      plugins.forEach((plugin: IPlugin) => {
        const value = {
          ...(plugin.displayMetaData || {}),
        } as LooseObject;
        if (!value) return;
        const nodeAttr = value.attrs || {};
        const name = value?.data?.name || plugin.info.name;
        // 中文名称按字节截断为 4 字，英文名称优先按单词截断到 10 字符，避免只显示 4 个字母
        const asciiName = /^[\x20-\x7e]+$/.test(name || "");
        const labelText = (() => {
          if (!name) return name;
          if (asciiName) {
            if (name.length <= 10) return name;
            let short = "";
            for (const word of name.split(/\s+/)) {
              const candidate = short ? `${short} ${word}` : word;
              if (candidate.length > 10) break;
              short = candidate;
            }
            if (!short || short.length < 5) {
              short = name.slice(0, 9).trimEnd();
            }
            return `${short}\u2026`;
          }
          return getBytes(name) > 7 && name.length > 4
            ? `${name.slice(0, 4)}\u2026`
            : name;
        })();
        const showName = {
          label: {
            fontSize: asciiName ? 11 : 12,
            refX: 0.5,
            refY: 0.99,
            textAnchor: "middle",
            textVerticalAnchor: "top",
            fill: "gray",
            fontFamily: "Arial, helvetica, sans-serif",
            text: labelText,
          },
        };
        value.attrs = Object.assign(showName, nodeAttr);
        value.width = 36;
        value.height = 45;
        if (!value.data) value.data = {};
        value.data.name = name;
        value.data.realMetaData = plugin.realMetaData;
        nodes.push(graph.createNode(value));
      });
      this.stencil?.load(nodes, groupName);
    }
  }
}

export const getCellName = (graph: Graph, name: string) => {
  let index = 0;
  const cells = graph.getCells();
  cells.forEach((cell) => {
    if (cell.data != null && cell.data.cellName != null) {
      const parseIndex = parseInt(cell.data.cellName.replace(/[^0-9]/gi, ""));
      if (!isNaN(parseIndex) && parseIndex > index) {
        index = parseIndex;
      }
    }
  });
  return `${name.replace(/\d+$/, "")}${index + 1}`;
};

export default StencilEx;
