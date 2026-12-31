import { Graph } from "@antv/x6";
import { register } from "@antv/x6-react-shape";
import { defaultPorts } from "/@/plugins/ports";
import { BUILTIN_GROUP_KEYS } from "/@/plugins/builtinGroups";
import type {
  IPlugin,
  PluginContext,
  PluginCtor,
  PluginGroupOptions,
  PluginRegisterOptions,
} from "./types";
import { definePlugin, isPlugin } from "./definePlugin";
import type { AttributeField } from "/@/components/attrs/core/types";
import { translate } from "/@/utils/translate";

type PluginListener = (plugins: IPlugin[]) => void;

/**
 * 分组排序约定：
 * - 内置分组占 10-100；
 * - 第三方分组 groupOrder 从 0 填写，实际排序值 = 101 + groupOrder，
 *   因此 groupOrder=0 即 101，排在内置分组之后。
 * - 不支持负数，负数按 0 处理。
 */
export const PLUGIN_GROUP_ORDER = {
  builtinMin: 10,
  builtinMax: 100,
  thirdPartyBase: 101,
} as const;

/**
 * 名称比较：排序权重一致时按名称升序（中文按拼音）。
 */
function compareByName(left: string, right: string) {
  return left.localeCompare(right, "zh-CN");
}

/**
 * 归一化排序值：
 * - 仅接受有限数字，其余返回 undefined；
 * - 不支持负数，负数按 0 处理。
 */
export function normalizeOrderValue(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return value < 0 ? 0 : value;
}

/**
 * 规范化分组选择器：
 * - 内置分组 key（basic / form / chart / 3d）原样使用；
 * - 传入内置分组的当前显示名时转换为 key，避免切换语言后失效；
 * - 其他分组名/标题原样保留。
 */
function normalizeGroupSelector(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  if ((BUILTIN_GROUP_KEYS as readonly string[]).includes(raw)) return raw;
  for (const key of BUILTIN_GROUP_KEYS) {
    if (translate(`plugins.${key}`) === raw) return key;
  }
  return raw;
}

/**
 * 插件管理器：统一注册、分组、排序、幂等注册 X6 shape。
 */
export class PluginManager {
  private plugins = new Map<string, IPlugin>();
  private groups = new Map<string, IPlugin[]>();
  private builtinIds = new Set<string>();
  private groupMeta = new Map<string, { title?: string; order?: number }>();
  private groupOrderOverride: string[] = [];
  private hiddenGroups = new Set<string>();
  private hideBuiltin = false;
  private warnedGroupConflicts = new Set<string>();
  private listeners = new Set<PluginListener>();
  private shapesReady = false;

  /** 供插件 register 使用的上下文 */
  get context(): PluginContext {
    return {
      Graph,
      registerReactShape: register,
      defaultPorts,
    };
  }

  onChange(listener: PluginListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    const list = this.list();
    this.listeners.forEach((fn) => fn(list));
  }

  /**
   * 注册一个已规范化的插件。
   *
   * - registered=false：跳过 shape 注册，也不写入注册表
   * - registered（默认 true）且 visible=false：注册 shape，但不进入组件库分组
   * - builtin=true：按内置组件参与排序，并可被 setHideBuiltin 从组件栏隐藏
   * - 立即幂等注册 shape
   */
  register(
    input: IPlugin | PluginCtor,
    options: PluginRegisterOptions = {}
  ): IPlugin {
    const plugin = definePlugin(input);
    // registered=false 表示组件作者明确要求不注册，连 shape 都不应注册。
    if (plugin.registered === false) {
      return plugin;
    }
    const id = plugin.info.id as string;
    if (this.plugins.has(id)) {
      this.unregister(id);
    }
    try {
      plugin.register(this.context);
    } catch (err) {
      console.warn(translate("plugin.registerFailed", { id }), err);
    }
    this.plugins.set(id, plugin);
    if (options.builtin) {
      this.builtinIds.add(id);
    } else {
      this.builtinIds.delete(id);
    }
    // registered 为 true、visible 为 false 时：shape 注册，但不进入组件库。
    if (plugin.visible !== false) {
      const groupName = plugin.info.group || translate("plugin.ungrouped");
      const bucket = this.groups.get(groupName) ?? [];
      bucket.push(plugin);
      this.groups.set(groupName, bucket);
    }
    this.emit();
    return plugin;
  }

  unregister(id: string) {
    const plugin = this.plugins.get(id);
    if (!plugin) return;
    this.plugins.delete(id);
    this.builtinIds.delete(id);
    const groupName = plugin.info.group || translate("plugin.ungrouped");
    const bucket = (this.groups.get(groupName) ?? []).filter(
      (item) => item.info.id !== id
    );
    if (bucket.length) this.groups.set(groupName, bucket);
    else this.groups.delete(groupName);
    this.emit();
  }

  get(id: string) {
    return this.plugins.get(id);
  }

  list() {
    return Array.from(this.plugins.values());
  }

  /** 判断插件是否为内置组件 */
  isBuiltin(id?: string) {
    return Boolean(id && this.builtinIds.has(id));
  }

  /**
   * 声明/覆盖分组信息（标题、排序）。
   * 优先级高于组件上的 groupOrder。
   */
  defineGroup(group: PluginGroupOptions) {
    if (!group?.name) return;
    const prev = this.groupMeta.get(group.name) ?? {};
    const order = normalizeOrderValue(group.order);
    this.groupMeta.set(group.name, {
      ...prev,
      ...(group.title !== undefined ? { title: group.title } : {}),
      ...(order !== undefined ? { order } : {}),
    });
    this.emit();
  }

  /**
   * 设置全局分组顺序（分组名数组），优先级最高；传空数组清除。
   */
  setGroupOrder(names: string[] = []) {
    this.groupOrderOverride = Array.isArray(names) ? [...names] : [];
    this.emit();
  }

  getGroupOrder() {
    return [...this.groupOrderOverride];
  }

  /**
   * 设置不显示的分组，传空数组清除。
   * 支持内置分组 key：basic / form / chart / 3d，也支持分组显示名。
   * 仅影响组件栏展示，shape 仍保持注册，已有画布可正常渲染。
   */
  setHiddenGroups(groups: string[] = []) {
    const next = new Set<string>();
    if (Array.isArray(groups)) {
      groups.forEach((group) => {
        const key = normalizeGroupSelector(group);
        if (key) next.add(key);
      });
    }
    const same =
      next.size === this.hiddenGroups.size &&
      Array.from(next).every((key) => this.hiddenGroups.has(key));
    if (same) return;
    this.hiddenGroups = next;
    this.emit();
  }

  /**
   * 设置单个分组是否在组件栏隐藏。
   * 支持内置分组 key（basic / form / chart / 3d）或分组显示名。
   */
  setGroupHidden(group: string, hidden: boolean = true) {
    const key = normalizeGroupSelector(group);
    if (!key) return;
    if (hidden) {
      if (this.hiddenGroups.has(key)) return;
      this.hiddenGroups.add(key);
    } else {
      if (!this.hiddenGroups.has(key)) return;
      this.hiddenGroups.delete(key);
    }
    this.emit();
  }

  /** 判断分组是否被隐藏（支持内置分组 key 与分组显示名） */
  isGroupHidden(group: string) {
    const key = normalizeGroupSelector(group);
    return key ? this.hiddenGroups.has(key) : false;
  }

  /** 当前隐藏的分组列表（内置分组返回 key，其余返回原名称） */
  getHiddenGroups(): string[] {
    return Array.from(this.hiddenGroups);
  }

  /**
   * 是否在组件栏中隐藏内置组件。
   * 仅影响组件库分组展示，内置 shape 仍保持注册，已有画布可正常渲染。
   */
  setHideBuiltin(hide: boolean = true) {
    if (this.hideBuiltin === hide) return;
    this.hideBuiltin = hide;
    this.emit();
  }

  isBuiltinHidden() {
    return this.hideBuiltin;
  }

  /**
   * 组件在分组内的实际排序值：
   * 不做偏移、不做上限限制，0 就是 0；负数不支持，按 0 处理。
   */
  private getEffectiveOrder(plugin: IPlugin) {
    return normalizeOrderValue(plugin.info.order) ?? 0;
  }

  private sortPlugins(plugins: IPlugin[]) {
    return plugins
      .map((plugin, index) => ({
        plugin,
        index,
        order: this.getEffectiveOrder(plugin),
        name: String(plugin.info.name ?? ""),
      }))
      .sort(
        (left, right) =>
          left.order - right.order ||
          compareByName(left.name, right.name) ||
          left.index - right.index
      )
      .map((item) => item.plugin);
  }

  /**
   * 计算分组排序值：
   * 1. defineGroup 声明的 order；
   * 2. 组件上的 groupOrder 取最小值，第三方实际值 = 101 + groupOrder（默认 0 即 101），
   *    内置未填写默认 100，填写时按原值；
   * 3. 同组显式 groupOrder 不一致时取最小值，开发环境提示。
   */
  private resolveGroupOrder(name: string, plugins: IPlugin[]) {
    const meta = this.groupMeta.get(name);
    if (
      meta &&
      typeof meta.order === "number" &&
      Number.isFinite(meta.order)
    ) {
      return meta.order;
    }

    const explicit: Array<{ id: string; value: number }> = [];
    let min = Number.POSITIVE_INFINITY;
    plugins.forEach((plugin) => {
      const builtin = this.isBuiltin(plugin.info.id);
      const raw = normalizeOrderValue(plugin.info.groupOrder);
      const value = builtin
        ? raw ?? PLUGIN_GROUP_ORDER.builtinMax
        : PLUGIN_GROUP_ORDER.thirdPartyBase + (raw ?? 0);
      if (raw !== undefined) {
        explicit.push({ id: String(plugin.info.id), value });
      }
      if (value < min) min = value;
    });

    const resolved =
      min === Number.POSITIVE_INFINITY
        ? PLUGIN_GROUP_ORDER.thirdPartyBase
        : min;

    if (explicit.length > 1) {
      const distinct = new Set(explicit.map((item) => item.value));
      const signature = `${name}:${explicit
        .map((item) => `${item.id}=${item.value}`)
        .sort()
        .join(",")}`;
      if (
        distinct.size > 1 &&
        import.meta.env.DEV &&
        !this.warnedGroupConflicts.has(signature)
      ) {
        this.warnedGroupConflicts.add(signature);
        console.warn(
          translate("plugin.groupOrderConflict", {
            group: name,
            order: resolved,
            sources: explicit
              .map((item) => `${item.id}(${item.value})`)
              .join(", "),
          })
        );
      }
    }

    return resolved;
  }

  /**
   * 返回排序后的分组列表（含分组标题与排序值）。
   * 隐藏内置组件时仅过滤组件库展示列表，不注销 shape。
   */
  getSortedGroups(): Array<{
    name: string;
    title: string;
    order: number;
    plugins: IPlugin[];
  }> {
    const entries: Array<{
      name: string;
      title: string;
      plugins: IPlugin[];
      order: number;
      rank: number;
    }> = [];

    for (const [name, bucket] of this.groups) {
      if (this.isGroupHidden(name)) continue;
      const visible = this.hideBuiltin
        ? bucket.filter((plugin) => !this.isBuiltin(plugin.info.id))
        : bucket;
      if (!visible.length) continue;
      const rankIndex = this.groupOrderOverride.indexOf(name);
      entries.push({
        name,
        title: this.groupMeta.get(name)?.title || name,
        plugins: this.sortPlugins(visible),
        // 分组位置按完整分组计算，隐藏内置组件不会让第三方分组顺序漂移
        order: this.resolveGroupOrder(name, bucket),
        rank: rankIndex === -1 ? Number.POSITIVE_INFINITY : rankIndex,
      });
    }

    entries.sort((left, right) => {
      if (left.rank !== right.rank) {
        if (left.rank === Number.POSITIVE_INFINITY) return 1;
        if (right.rank === Number.POSITIVE_INFINITY) return -1;
        return left.rank - right.rank;
      }
      if (left.order !== right.order) return left.order - right.order;
      // 排序权重一致时按分组名称（显示标题）排序
      return (
        compareByName(left.title, right.title) ||
        left.name.localeCompare(right.name)
      );
    });

    return entries.map((entry) => ({
      name: entry.name,
      title: entry.title,
      order: entry.order,
      plugins: entry.plugins,
    }));
  }

  /**
   * 返回排序后的分组映射，供组件库等按顺序遍历。
   */
  getGroups() {
    return new Map(
      this.getSortedGroups().map(({ name, plugins }) => [name, plugins])
    );
  }

  getByGroup(group: string) {
    if (this.isGroupHidden(group)) return [];
    const bucket = this.groups.get(group) ?? [];
    const visible = this.hideBuiltin
      ? bucket.filter((plugin) => !this.isBuiltin(plugin.info.id))
      : bucket;
    return this.sortPlugins(visible);
  }

  /**
   * 根据节点 shape 查找插件声明的 fields。
   * 组件只要在插件上声明 fields 即可自动接入属性面板。
   */
  getAttributeFieldsByShape(shape: string): AttributeField[] | undefined {
    for (const plugin of this.plugins.values()) {
      const meta = plugin.realMetaData;
      const pluginShape = typeof meta?.shape === "string" ? meta.shape : undefined;
      if (pluginShape !== shape) continue;
      const withResolved = plugin as IPlugin & {
        getResolvedFields?: () => AttributeField[];
      };
      const fields = withResolved.getResolvedFields?.() ?? plugin.fields;
      if (!fields?.length) continue;
      return fields;
    }
    return undefined;
  }

  clear() {
    this.plugins.clear();
    this.groups.clear();
    this.builtinIds.clear();
    this.groupMeta.clear();
    this.groupOrderOverride = [];
    this.hiddenGroups.clear();
    this.warnedGroupConflicts.clear();
    this.hideBuiltin = false;
    this.shapesReady = false;
    this.emit();
  }

  /**
   * 加载内置插件构造器列表（只实例化一次）。
   */
  loadBuiltins(ctors: PluginCtor[]) {
    ctors.forEach((Ctor) => {
      try {
        this.register(Ctor, { builtin: true });
      } catch (err) {
      console.warn(translate("plugin.builtinLoadFailed"), Ctor?.name, err);
      }
    });
    this.shapesReady = true;
  }

  /**
   * 确保全部已加载插件的 shape 已注册（预览页使用，避免再 new 一遍）。
   */
  ensureShapesRegistered() {
    if (this.shapesReady && this.plugins.size > 0) {
      this.plugins.forEach((plugin) => plugin.register(this.context));
      return;
    }
    this.plugins.forEach((plugin) => plugin.register(this.context));
    this.shapesReady = true;
  }

  /**
   * 从未知模块提取并注册插件。
   */
  registerFromModule(
    mod: unknown,
    source?: string,
    options: PluginRegisterOptions = {}
  ) {
    if (typeof mod === "function" || isPlugin(mod)) {
      return this.register(mod as IPlugin | PluginCtor, options);
    }
    const record = mod as Record<string, unknown> | null;
    const candidate = record?.default || record?.plugin;
    if (candidate) {
      return this.register(candidate as IPlugin | PluginCtor, options);
    }
    console.warn(
      translate("plugin.moduleResolveFailed", {
        source: source ?? "unknown",
      })
    );
    return null;
  }
}

export const pluginManager = new PluginManager();

if (typeof window !== "undefined") {
  window.LWDesign = {
    ...(window.LWDesign || {}),
    definePlugin: (plugin: unknown) => pluginManager.register(plugin as IPlugin),
    setHideBuiltin: (hide: boolean = true) => pluginManager.setHideBuiltin(hide),
    setHiddenGroups: (groups: string[] = []) =>
      pluginManager.setHiddenGroups(groups),
    setGroupHidden: (group: string, hidden: boolean = true) =>
      pluginManager.setGroupHidden(group, hidden),
  };
}
