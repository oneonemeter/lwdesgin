import type {
  ComponentRuntimeSpec,
  PageRuntime,
  RuntimeAction,
  RuntimeDataSourceAdapter,
  RuntimeEvent,
  RuntimeEventType,
  RuntimeBinding,
  RuntimeLogEntry,
  RuntimeNodeState,
  RuntimeSnapshot,
  RuntimeSourceConfig,
  RuntimeSourceHost,
  RuntimeValueMeta,
  RuntimeVariable,
  RuntimeVariableState,
} from "./types";
import {
  coerceVariableValue,
  createRuntimeId,
  isValidVariableKey,
  normalizeNodeRuntime,
  normalizePageRuntime,
} from "./normalize";
import { tryEvaluateExpression, toBoolean } from "./expression";
import { createDataSourceAdapter } from "./adapters";
import { setActiveRuntimeStore } from "./activeStore";
import { translate } from "/@/utils/translate";

const MAX_ACTION_DEPTH = 8;
const MAX_ACTIONS_PER_RUN = 400;
const MAX_LOGS = 200;

/** 可测试的节点最小结构 */
export interface RuntimeNodeLike {
  id?: string;
  shape?: string;
  data?: LooseObject;
  getData?: () => LooseObject;
}

export interface RuntimeGraphLike {
  getCells(): unknown[];
  getCellById?(id: string): unknown;
}

export interface RuntimeStoreOptions {
  graph?: RuntimeGraphLike | null;
  pageRuntime?: unknown;
  session?: RuntimeSession;
  navigatePage?: (target: string | number) => void;
  onMessage?: (text: string, tone: "info" | "warn" | "error") => void;
  resolveSpec?: (shape: string) => ComponentRuntimeSpec | undefined;
}

/** 跨页面保留的全局 / 会话变量 */
export class RuntimeSession {
  private values = new Map<string, { value: unknown; meta?: Partial<RuntimeValueMeta> }>();

  has(key: string) {
    return this.values.has(key);
  }

  get(key: string) {
    return this.values.get(key)?.value;
  }

  set(key: string, value: unknown, meta?: Partial<RuntimeValueMeta>) {
    this.values.set(key, { value, meta });
  }

  clear() {
    this.values.clear();
  }
}

function getNodeData(node: RuntimeNodeLike | null | undefined): LooseObject {
  if (!node) return {};
  if (typeof node.getData === "function") {
    try {
      return node.getData() ?? {};
    } catch {
      return {};
    }
  }
  return node.data ?? {};
}

function inferVariableType(value: unknown): RuntimeVariable["type"] {
  if (typeof value === "number") return "number";
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "string") return "string";
  return "any";
}

function valuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (left == null || right == null) return false;
  if (typeof left === "object" || typeof right === "object") {
    try {
      return JSON.stringify(left) === JSON.stringify(right);
    } catch {
      return false;
    }
  }
  return false;
}

function withPath(
  base: Record<string, unknown>,
  path: string[],
  value: unknown
): Record<string, unknown> {
  const [head, ...rest] = path;
  const next: Record<string, unknown> = { ...base };
  if (!head) return next;
  if (rest.length === 0) {
    next[head] = value;
    return next;
  }
  const current = next[head];
  const childBase =
    current && typeof current === "object" && !Array.isArray(current)
      ? (current as Record<string, unknown>)
      : {};
  next[head] = withPath(childBase, rest, value);
  return next;
}

function readPath(base: unknown, path: string[] | undefined): unknown {
  if (!path?.length) return undefined;
  let current: unknown = base;
  for (const key of path) {
    if (current == null) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function simpleVariableKey(expression: string): string | null {
  const trimmed = expression.trim();
  if (!isValidVariableKey(trimmed)) return null;
  return trimmed;
}

/**
 * 页面运行时 store。
 *
 * 数据流：事件 / 用户输入 / 数据源适配器 → 变量 → 绑定 → 组件视图。
 * 页面只引用变量，实时数据源由适配器写入变量，因此无数据源时页面仍可通过
 * 初始值、事件动作与本地模拟完整操作。
 */
export class RuntimeStore implements RuntimeSourceHost {
  private graph: RuntimeGraphLike | null;
  private pageRuntime: ReturnType<typeof normalizePageRuntime>;
  private variables = new Map<string, RuntimeVariableState>();
  private listeners = new Set<() => void>();
  private logListeners = new Set<() => void>();
  private logs: RuntimeLogEntry[] = [];
  private logSeq = 0;
  private version = 0;
  private session: RuntimeSession;
  private adapters: Array<{
    source: RuntimeSourceConfig;
    adapter: RuntimeDataSourceAdapter;
  }> = [];
  private navigatePage?: (target: string | number) => void;
  private onMessage?: (text: string, tone: "info" | "warn" | "error") => void;
  private resolveSpec?: RuntimeStoreOptions["resolveSpec"];
  private started = false;
  private disposed = false;
  private actionDepth = 0;
  private actionBudget = 0;
  private warned = new Set<string>();

  constructor(options: RuntimeStoreOptions = {}) {
    this.graph = options.graph ?? null;
    this.session = options.session ?? new RuntimeSession();
    this.navigatePage = options.navigatePage;
    this.onMessage = options.onMessage;
    this.resolveSpec = options.resolveSpec;
    this.pageRuntime = normalizePageRuntime(options.pageRuntime);
    this.pageRuntime.variables?.forEach((definition) => {
      this.addVariable(definition);
    });
  }

  /** 页面运行时配置（已归一化） */
  getPageRuntime(): PageRuntime {
    return this.pageRuntime;
  }

  private addVariable(definition: RuntimeVariable) {
    if (!definition.key || this.variables.has(definition.key)) return;
    const type = definition.type ?? "any";
    const scope = definition.scope ?? "page";
    const initial = coerceVariableValue(definition.initial, type);
    let value = initial;
    if (scope !== "page") {
      if (this.session.has(definition.key)) {
        value = coerceVariableValue(this.session.get(definition.key), type);
      } else {
        this.session.set(definition.key, initial);
      }
    }
    this.variables.set(definition.key, {
      definition: { ...definition, type, scope, initial },
      value,
      meta: { at: Date.now(), quality: "good" },
    });
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  subscribeLogs(listener: () => void) {
    this.logListeners.add(listener);
    return () => {
      this.logListeners.delete(listener);
    };
  }

  getVersion() {
    return this.version;
  }

  getSnapshot(): RuntimeSnapshot {
    const variables: Record<string, RuntimeVariableState> = {};
    this.variables.forEach((state, key) => {
      variables[key] = {
        definition: { ...state.definition },
        value: state.value,
        meta: { ...state.meta },
      };
    });
    return { version: this.version, variables };
  }

  getLogs(): RuntimeLogEntry[] {
    return this.logs.slice();
  }

  clearLogs() {
    this.logs = [];
    this.emitLogs();
  }

  log(tone: RuntimeLogEntry["tone"], text: string) {
    this.logSeq += 1;
    this.logs.push({ id: this.logSeq, time: Date.now(), tone, text });
    if (this.logs.length > MAX_LOGS) {
      this.logs.splice(0, this.logs.length - MAX_LOGS);
    }
    this.emitLogs();
  }

  private emitLogs() {
    this.logListeners.forEach((listener) => listener());
  }

  private emit() {
    this.version += 1;
    this.listeners.forEach((listener) => listener());
  }

  /** 应用动效/音乐绑定：表达式结果直接写入节点开关值，触发动画与音频 */
  private applyMediaBindings(
    node: RuntimeNodeLike & { setData?: (data: LooseObject) => void },
    runtime: { bindings?: RuntimeBinding[] }
  ): boolean {
    const bindings = (runtime.bindings ?? []).filter(
      (binding) =>
        binding.enabled !== false &&
        (binding.target === "animation" || binding.target === "sound")
    );
    if (!bindings.length) return false;
    const data = getNodeData(node);
    const values: Record<string, unknown> = { ...(data.values ?? {}) };
    let changed = false;
    bindings.forEach((binding) => {
      const expression = binding.expression?.trim();
      if (!expression) return;
      const result = tryEvaluateExpression(expression, this.getScope());
      if (!result.ok) return;
      const bool = toBoolean(result.value);
      if (binding.target === "animation") {
        const animation = values.animation as Record<string, unknown> | undefined;
        if (animation && animation.value !== bool) {
          values.animation = { ...animation, value: bool };
          changed = true;
        }
      } else {
        const soundData = values.soundData as Record<string, unknown> | undefined;
        if (soundData && soundData.value !== bool) {
          values.soundData = { ...soundData, value: bool };
          changed = true;
        }
      }
    });
    if (changed && typeof node.setData === "function") {
      node.setData({ values });
    }
    return changed;
  }

  private syncNativeNodes() {
    const graph = this.graph;
    if (!graph) return;
    let cells: unknown[];
    try {
      cells = graph.getCells();
    } catch {
      return;
    }
    cells.forEach((cell) => {
      const node = cell as RuntimeNodeLike & {
        isNode?: () => boolean;
        isEdge?: () => boolean;
        setVisible?: (visible: boolean) => void;
        attr?: (path: string, value: unknown) => void;
        setData?: (data: LooseObject) => void;
      };
      const isEdgeCell =
        typeof node?.isEdge === "function" ? node.isEdge() : false;
      const isNodeCell =
        typeof node?.isNode === "function" ? node.isNode() : !isEdgeCell;
      const data = getNodeData(node);
      if (!data.runtime) return;
      const runtime = normalizeNodeRuntime(data.runtime);
      // 动效/音乐绑定对所有节点与连线生效（含 React 组件节点）
      if (this.applyMediaBindings(node, runtime)) return;
      const bindings = runtime.bindings ?? [];
      if (isEdgeCell) {
        // 连线：显隐用 setVisible，颜色绑定作用于线条描边
        const hasEdgeStyleBinding = bindings.some(
          (binding) =>
            binding.enabled !== false &&
            (binding.target === "visible" || binding.target === "color")
        );
        if (!hasEdgeStyleBinding) return;
        const state = this.resolveNodeState(node, data.values ?? {});
        try {
          if (bindings.some((b) => b.target === "visible" && b.enabled !== false)) {
            node.setVisible?.(state.visible);
          }
          if (
            state.color &&
            bindings.some((b) => b.target === "color" && b.enabled !== false)
          ) {
            node.attr?.("line/stroke", state.color);
          }
        } catch {
          // 原生连线可能已被销毁，忽略
        }
        return;
      }
      if (!isNodeCell) return;
      const shape = node?.shape ?? "";
      // React 组件由 ComponentShell 应用绑定样式
      if (shape.startsWith("shape-")) return;
      const hasStyleBinding = bindings.some(
        (binding) =>
          binding.enabled !== false &&
          (binding.target === "visible" ||
            binding.target === "fill" ||
            binding.target === "color")
      );
      if (!hasStyleBinding) return;
      const state = this.resolveNodeState(node, data.values ?? {});
      try {
        if (bindings.some((b) => b.target === "visible" && b.enabled !== false)) {
          node.attr?.("body/display", state.visible ? "" : "none");
          node.attr?.("text/display", state.visible ? "" : "none");
        }
        if (state.fill && bindings.some((b) => b.target === "fill" && b.enabled !== false)) {
          node.attr?.("body/fill", state.fill);
        }
        if (state.color && bindings.some((b) => b.target === "color" && b.enabled !== false)) {
          node.attr?.("text/fill", state.color);
        }
      } catch {
        // 原生节点可能已被销毁，忽略
      }
    });
  }

  getVariable(key: string): unknown {
    return this.variables.get(key)?.value;
  }

  /** 判断节点是否属于当前 store 的画布（避免预览时影响背后的设计器画布） */
  ownsNode(node: RuntimeNodeLike | null | undefined): boolean {
    if (!node) return false;
    if (!this.graph) return true;
    // 优先按节点 id 在当前画布中查找，避免设计态与预览画布相互干扰
    const id = node.id;
    if (id && typeof this.graph.getCellById === "function") {
      try {
        return this.graph.getCellById(id) === node;
      } catch {
        return false;
      }
    }
    // 兜底：X6 节点的 model 指向 Graph 的 Model 实例，而不是 Graph 本身
    const model = (node as { model?: unknown }).model;
    if (!model) return false;
    const graphModel = (this.graph as { model?: unknown }).model;
    return graphModel ? model === graphModel : model === this.graph;
  }

  private getScope(extraScope?: Record<string, unknown>): Record<string, unknown> {
    const scope: Record<string, unknown> = {};
    this.variables.forEach((state, key) => {
      scope[key] = state.value;
    });
    return extraScope ? { ...scope, ...extraScope } : scope;
  }

  evaluate(expression: string, extraScope?: Record<string, unknown>): unknown {
    if (!expression) return undefined;
    const result = tryEvaluateExpression(expression, this.getScope(extraScope));
    return result.ok ? result.value : undefined;
  }

  private evaluateWithLog(
    expression: string,
    extraScope?: Record<string, unknown>
  ): unknown {
    if (!expression) return undefined;
    const result = tryEvaluateExpression(expression, this.getScope(extraScope));
    if (!result.ok) {
      const key = `expr:${expression}`;
      if (!this.warned.has(key)) {
        this.warned.add(key);
        this.log(
          "error",
          translate("runtime.log.expressionError", {
            expression,
            error: result.error ?? "",
          })
        );
      }
      return undefined;
    }
    return result.value;
  }

  setVariable(
    key: string,
    value: unknown,
    meta?: Partial<RuntimeValueMeta>
  ): void {
    if (this.disposed) return;
    if (!isValidVariableKey(key)) {
      this.log("warn", translate("runtime.log.invalidVariable", { key }));
      return;
    }
    let state = this.variables.get(key);
    if (!state) {
      // 动作写入未声明的变量时自动补建
      this.addVariable({
        key,
        type: inferVariableType(value),
        initial: undefined,
        scope: "page",
      });
      state = this.variables.get(key);
    }
    if (!state) return;
    const type = state.definition.type ?? "any";
    const nextValue = coerceVariableValue(value, type);
    if (valuesEqual(state.value, nextValue)) {
      state.meta = {
        at: Date.now(),
        quality: "good",
        ...meta,
      };
      return;
    }
    state.value = nextValue;
    state.meta = {
      at: Date.now(),
      quality: "good",
      ...meta,
    };
    if (state.definition.scope !== "page") {
      this.session.set(key, nextValue, state.meta);
    }
    this.emit();
    this.syncNativeNodes();
    this.triggerWatchers(key);
  }

  toggleVariable(key: string) {
    this.setVariable(key, !toBoolean(this.getVariable(key)));
  }

  private triggerWatchers(key: string) {
    const watchers = this.pageRuntime.watchers ?? [];
    if (!watchers.length) return;
    if (this.actionDepth >= MAX_ACTION_DEPTH) {
      this.log("warn", translate("runtime.log.watchLoop"));
      return;
    }
    watchers.forEach((watcher) => {
      if (watcher.variable !== key) return;
      if (watcher.condition) {
        const passed = this.evaluateWithLog(watcher.condition);
        if (!toBoolean(passed)) return;
      }
      this.runActions(watcher.actions, `watch:${watcher.variable}`);
    });
  }

  resetVariables(target?: string) {
    if (target && isValidVariableKey(target)) {
      const state = this.variables.get(target);
      if (!state) return;
      this.applyVariableReset(state);
      this.emit();
      this.syncNativeNodes();
      return;
    }
    this.variables.forEach((state) => {
      if (state.definition.scope === "page") {
        this.applyVariableReset(state);
      }
    });
    this.emit();
    this.syncNativeNodes();
    this.log("info", translate("runtime.log.reset"));
  }

  private applyVariableReset(state: RuntimeVariableState) {
    const next = coerceVariableValue(
      state.definition.initial,
      state.definition.type ?? "any"
    );
    state.value = next;
    state.meta = { at: Date.now(), quality: "good" };
    if (state.definition.scope !== "page") {
      this.session.set(state.definition.key, next);
    }
  }

  /** 执行动作列表；带循环深度与单次执行次数保护 */
  runActions(actions: RuntimeAction[] = [], label = "") {
    if (!actions.length || this.disposed) return;
    if (this.actionDepth >= MAX_ACTION_DEPTH) {
      this.log("warn", translate("runtime.log.tooManyActions"));
      return;
    }
    if (this.actionDepth === 0) {
      this.actionBudget = 0;
    }
    this.actionDepth += 1;
    try {
      for (const action of actions) {
        if (this.actionBudget >= MAX_ACTIONS_PER_RUN) {
          this.log("warn", translate("runtime.log.tooManyActions"));
          break;
        }
        this.actionBudget += 1;
        if (action.condition) {
          const passed = this.evaluateWithLog(action.condition);
          if (!toBoolean(passed)) continue;
        }
        this.executeAction(action, label);
      }
    } finally {
      this.actionDepth -= 1;
    }
  }

  private resolveActionValue(raw: string | undefined): unknown {
    if (raw === undefined || raw === "") return "";
    const result = tryEvaluateExpression(raw, this.getScope());
    if (result.ok) return result.value;
    // 表达式语法不成立时按字面文本处理，便于 message/text 等直接写中文
    return raw;
  }

  private executeAction(action: RuntimeAction, label: string) {
    switch (action.type) {
      case "setVar": {
        const target = action.target?.trim();
        if (!target || !isValidVariableKey(target)) {
          this.log("warn", translate("runtime.log.invalidVariable", { key: target ?? "" }));
          return;
        }
        const value = this.resolveActionValue(action.value);
        this.log(
          "info",
          translate("runtime.log.actionSetVar", {
            key: target,
            value: typeof value === "object" ? JSON.stringify(value) : String(value),
          })
        );
        this.setVariable(target, value);
        break;
      }
      case "toggleVar": {
        const target = action.target?.trim();
        if (!target || !isValidVariableKey(target)) {
          this.log("warn", translate("runtime.log.invalidVariable", { key: target ?? "" }));
          return;
        }
        this.log("info", translate("runtime.log.actionToggleVar", { key: target }));
        this.toggleVariable(target);
        break;
      }
      case "navigatePage": {
        const target = action.page ?? action.value ?? action.target;
        if (target === undefined || target === "") return;
        this.log("info", translate("runtime.log.navigate", { page: String(target) }));
        this.navigatePage?.(target);
        break;
      }
      case "openUrl": {
        const url = this.resolveActionValue(action.url);
        if (typeof url !== "string" || !url) return;
        this.log("info", translate("runtime.log.openUrl", { url }));
        if (typeof window !== "undefined") {
          window.open(url, "_blank", "noopener,noreferrer");
        }
        break;
      }
      case "message": {
        const text = this.resolveActionValue(action.text);
        const message = text == null ? "" : String(text);
        if (!message) return;
        this.log("info", translate("runtime.log.message", { text: message }));
        if (this.onMessage) this.onMessage(message, "info");
        break;
      }
      case "resetVars": {
        const target = action.target?.trim();
        if (action.value === "all") {
          this.resetVariables();
          this.session.clear();
        } else {
          this.resetVariables(target || undefined);
        }
        break;
      }
      case "callSource": {
        this.callSource(action);
        break;
      }
      default:
        break;
    }
  }

  private callSource(action: RuntimeAction) {
    const entry = action.sourceId
      ? this.adapters.find((item) => item.source.id === action.sourceId)
      : this.adapters[0];
    if (!entry) {
      this.log(
        "warn",
        translate("runtime.log.sourceNotFound", { id: action.sourceId ?? "" })
      );
      return;
    }
    const sourceKey = action.target?.trim() || "value";
    const value = this.resolveActionValue(action.value);
    if (typeof entry.adapter.write !== "function") {
      this.log("warn", translate("runtime.log.sourceNoWrite", { type: entry.adapter.type }));
      return;
    }
    entry.adapter.write(this, entry.source, sourceKey, value);
    this.log(
      "info",
      translate("runtime.log.sourceWrite", {
        source: entry.source.id,
        key: sourceKey,
      })
    );
  }

  dispatchNodeEvent(node: RuntimeNodeLike | null | undefined, type: RuntimeEventType) {
    if (!node || this.disposed) return;
    const data = getNodeData(node);
    if (!data.runtime) return;
    const runtime = normalizeNodeRuntime(data.runtime);
    const events = (runtime.events ?? []).filter((event) => event.type === type);
    if (!events.length) return;
    this.runEvents(events, `node:${node.id ?? ""}:${type}`);
  }

  dispatchPageEvent(type: RuntimeEventType) {
    const events = (this.pageRuntime.events ?? []).filter(
      (event) => event.type === type
    );
    if (!events.length) return;
    this.runEvents(events, `page:${type}`);
  }

  private runEvents(events: RuntimeEvent[], label: string) {
    if (this.actionDepth >= MAX_ACTION_DEPTH) {
      this.log("warn", translate("runtime.log.tooManyActions"));
      return;
    }
    if (this.actionDepth === 0) this.actionBudget = 0;
    events.forEach((event) => {
      if (event.condition) {
        const passed = this.evaluateWithLog(event.condition);
        if (!toBoolean(passed)) return;
      }
      this.log("info", translate("runtime.log.event", { name: label }));
      this.runActions(event.actions, label);
    });
  }

  /** 组件内部修改了节点值后，将双向绑定写回变量 */
  handleNodeDataChange(node: RuntimeNodeLike | null | undefined) {
    if (!node || this.disposed) return;
    const data = getNodeData(node);
    if (!data.runtime) return;
    const runtime = normalizeNodeRuntime(data.runtime);
    const twoWayBindings = (runtime.bindings ?? []).filter(
      (binding) =>
        binding.enabled !== false &&
        binding.target === "value" &&
        binding.mode === "twoWay"
    );
    if (!twoWayBindings.length) return;
    const spec = node.shape ? this.resolveSpec?.(node.shape) : undefined;
    const values = data.values ?? {};
    let changed = false;
    twoWayBindings.forEach((binding) => {
      const key = simpleVariableKey(binding.expression);
      if (!key) return;
      const raw = spec?.valuePath?.length
        ? readPath(values, spec.valuePath)
        : undefined;
      if (raw === undefined) return;
      const type = spec?.valueType;
      const next = type && type !== "any" ? coerceVariableValue(raw, type) : raw;
      if (!valuesEqual(this.getVariable(key), next)) {
        this.setVariable(key, next);
        changed = true;
      }
    });
    if (changed) {
      this.dispatchNodeEvent(node, "change");
    }
  }

  /** 计算节点最终渲染值：基础值 + 绑定覆盖 */
  resolveNodeState(
    node: RuntimeNodeLike | null | undefined,
    baseValues: Record<string, unknown>,
    spec?: ComponentRuntimeSpec
  ): RuntimeNodeState {
    const state: RuntimeNodeState = {
      values: baseValues,
      visible: true,
      disabled: false,
    };
    const data = getNodeData(node);
    if (!data.runtime) return state;
    const runtime = normalizeNodeRuntime(data.runtime);
    const bindings = runtime.bindings ?? [];
    if (!bindings.length) return state;
    let values = baseValues;
    let hasValueOverride = false;
    bindings.forEach((binding) => {
      if (binding.enabled === false) return;
      const expression = binding.expression?.trim();
      if (!expression) return;
      const result = tryEvaluateExpression(expression, this.getScope());
      if (!result.ok) {
        const warnKey = `binding:${expression}`;
        if (!this.warned.has(warnKey)) {
          this.warned.add(warnKey);
          this.log(
            "error",
            translate("runtime.log.expressionError", {
              expression,
              error: result.error ?? "",
            })
          );
        }
        return;
      }
      const value = result.value;
      switch (binding.target) {
        case "visible":
          state.visible = value === undefined ? true : toBoolean(value);
          break;
        case "disabled":
          state.disabled = value === undefined ? false : toBoolean(value);
          break;
        case "fill":
          if (typeof value === "string" && value) state.fill = value;
          break;
        case "color":
          if (typeof value === "string" && value) state.color = value;
          break;
        case "value": {
          const path = spec?.valuePath;
          if (!path?.length) break;
          const nextValue =
            spec?.valueType && spec.valueType !== "any"
              ? coerceVariableValue(value, spec.valueType)
              : value;
          values = withPath(values, path, nextValue) as Record<string, unknown>;
          hasValueOverride = true;
          break;
        }
        default:
          break;
      }
    });
    if (hasValueOverride) state.values = values;
    return state;
  }

  start() {
    if (this.started || this.disposed) return;
    this.started = true;
    setActiveRuntimeStore(this);
    const sources = this.pageRuntime.sources ?? [];
    sources.forEach((source) => {
      if (source.enabled === false) return;
      const adapter = createDataSourceAdapter(source.type);
      if (!adapter) {
        this.log(
          "warn",
          translate("runtime.log.sourceMissing", { type: source.type })
        );
        return;
      }
      try {
        adapter.connect(this, source);
        this.adapters.push({ source, adapter });
      } catch (error) {
        this.log(
          "error",
          translate("runtime.log.sourceMissing", { type: source.type }) +
            `: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });
    this.log("info", translate("runtime.log.started"));
    this.dispatchPageEvent("load");
  }

  stop() {
    if (this.disposed) return;
    this.dispatchPageEvent("leave");
    this.adapters.forEach(({ adapter }) => {
      try {
        adapter.disconnect();
      } catch {
        // 适配器清理失败不影响其它清理
      }
    });
    this.adapters = [];
    this.disposed = true;
    this.listeners.clear();
    this.logListeners.clear();
    setActiveRuntimeStore(null);
  }

  /** 兼容别名 */
  dispose() {
    this.stop();
  }

  /** 供商业版或测试动态注入适配器（用于不经过页面配置的场景） */
  attachAdapter(source: RuntimeSourceConfig, adapter: RuntimeDataSourceAdapter) {
    adapter.connect(this, source);
    this.adapters.push({ source, adapter });
  }

  createActionId() {
    return createRuntimeId("action");
  }
}
