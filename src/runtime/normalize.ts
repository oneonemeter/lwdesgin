import type {
  NodeRuntime,
  PageRuntime,
  RuntimeAction,
  RuntimeActionType,
  RuntimeBinding,
  RuntimeBindingTarget,
  RuntimeCarouselConfig,
  RuntimeEvent,
  RuntimeEventType,
  RuntimeFitMode,
  RuntimeSourceConfig,
  RuntimeThemeName,
  RuntimeVariable,
  RuntimeVariableScope,
  RuntimeVariableType,
  RuntimeWatcher,
} from "./types";

const VARIABLE_TYPES: RuntimeVariableType[] = [
  "string",
  "number",
  "boolean",
  "any",
];
const VARIABLE_SCOPES: RuntimeVariableScope[] = ["page", "global", "session"];
const BINDING_TARGETS: RuntimeBindingTarget[] = [
  "value",
  "visible",
  "disabled",
  "fill",
  "color",
  "animation",
  "sound",
];
const EVENT_TYPES: RuntimeEventType[] = [
  "click",
  "dblclick",
  "change",
  "load",
  "leave",
];
const ACTION_TYPES: RuntimeActionType[] = [
  "setVar",
  "toggleVar",
  "navigatePage",
  "openUrl",
  "message",
  "resetVars",
  "callSource",
];
const THEMES: RuntimeThemeName[] = ["dark", "light", "industrial"];
const FITS: RuntimeFitMode[] = ["contain", "stretch"];

let idSeed = 0;

/** 生成运行时配置 id，便于编辑器增删条目 */
export function createRuntimeId(prefix: string = "rt"): string {
  idSeed += 1;
  return `${prefix}-${Date.now().toString(36)}-${idSeed.toString(36)}`;
}

export function isValidVariableKey(key: unknown): key is string {
  return typeof key === "string" && /^[A-Za-z_$][\w$]*$/.test(key);
}

export function normalizeVariableType(value: unknown): RuntimeVariableType {
  return VARIABLE_TYPES.includes(value as RuntimeVariableType)
    ? (value as RuntimeVariableType)
    : "any";
}

export function normalizeVariableScope(value: unknown): RuntimeVariableScope {
  return VARIABLE_SCOPES.includes(value as RuntimeVariableScope)
    ? (value as RuntimeVariableScope)
    : "page";
}

/** 按类型把初始值转换为运行时值 */
export function coerceVariableValue(
  value: unknown,
  type: RuntimeVariableType
): unknown {
  switch (type) {
    case "number": {
      if (typeof value === "number") {
        return Number.isFinite(value) ? value : 0;
      }
      if (typeof value === "string" && value.trim() !== "") {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
      }
      if (typeof value === "boolean") return value ? 1 : 0;
      return 0;
    }
    case "boolean": {
      if (typeof value === "boolean") return value;
      if (typeof value === "number") return value !== 0;
      if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        return normalized === "true" || normalized === "1";
      }
      return false;
    }
    case "string": {
      if (value == null) return "";
      if (typeof value === "string") return value;
      return String(value);
    }
    case "any":
    default:
      return value;
  }
}

export function normalizeRuntimeVariable(input: unknown): RuntimeVariable {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const key = isValidVariableKey(raw.key) ? raw.key : "";
  const type = normalizeVariableType(raw.type);
  return {
    key,
    label: typeof raw.label === "string" ? raw.label : undefined,
    type,
    initial: coerceVariableValue(raw.initial, type),
    scope: normalizeVariableScope(raw.scope),
  };
}

export function normalizeRuntimeVariables(input: unknown): RuntimeVariable[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const list: RuntimeVariable[] = [];
  input.forEach((item) => {
    const variable = normalizeRuntimeVariable(item);
    if (!variable.key || seen.has(variable.key)) return;
    seen.add(variable.key);
    list.push(variable);
  });
  return list;
}

export function normalizeRuntimeBinding(input: unknown): RuntimeBinding {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const target = BINDING_TARGETS.includes(
    raw.target as RuntimeBindingTarget
  )
    ? (raw.target as RuntimeBindingTarget)
    : "value";
  return {
    id:
      typeof raw.id === "string" && raw.id
        ? raw.id
        : createRuntimeId("binding"),
    target,
    expression: typeof raw.expression === "string" ? raw.expression : "",
    mode: target === "value" && raw.mode === "twoWay" ? "twoWay" : "oneWay",
    enabled: raw.enabled !== false,
  };
}

export function normalizeNodeRuntime(input: unknown): NodeRuntime {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const bindings = Array.isArray(raw.bindings)
    ? raw.bindings.map(normalizeRuntimeBinding)
    : [];
  const events = Array.isArray(raw.events)
    ? raw.events.map(normalizeRuntimeEvent)
    : [];
  return { bindings, events };
}

export function normalizeRuntimeAction(input: unknown): RuntimeAction {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const type = ACTION_TYPES.includes(raw.type as RuntimeActionType)
    ? (raw.type as RuntimeActionType)
    : "setVar";
  const action: RuntimeAction = {
    id:
      typeof raw.id === "string" && raw.id ? raw.id : createRuntimeId("action"),
    type,
  };
  if (typeof raw.condition === "string") action.condition = raw.condition;
  if (typeof raw.target === "string") action.target = raw.target;
  if (typeof raw.value === "string") action.value = raw.value;
  if (typeof raw.page === "string" || typeof raw.page === "number") {
    action.page = raw.page;
  }
  if (typeof raw.url === "string") action.url = raw.url;
  if (typeof raw.text === "string") action.text = raw.text;
  if (typeof raw.sourceId === "string") action.sourceId = raw.sourceId;
  return action;
}

export function normalizeRuntimeEvent(input: unknown): RuntimeEvent {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const type = EVENT_TYPES.includes(raw.type as RuntimeEventType)
    ? (raw.type as RuntimeEventType)
    : "click";
  return {
    id:
      typeof raw.id === "string" && raw.id ? raw.id : createRuntimeId("event"),
    type,
    condition:
      typeof raw.condition === "string" && raw.condition
        ? raw.condition
        : undefined,
    actions: Array.isArray(raw.actions)
      ? raw.actions.map(normalizeRuntimeAction)
      : [],
  };
}

export function normalizeRuntimeEvents(input: unknown): RuntimeEvent[] {
  return Array.isArray(input) ? input.map(normalizeRuntimeEvent) : [];
}

export function normalizeRuntimeWatcher(input: unknown): RuntimeWatcher {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  return {
    id:
      typeof raw.id === "string" && raw.id ? raw.id : createRuntimeId("watch"),
    variable: typeof raw.variable === "string" ? raw.variable : "",
    condition:
      typeof raw.condition === "string" && raw.condition
        ? raw.condition
        : undefined,
    actions: Array.isArray(raw.actions)
      ? raw.actions.map(normalizeRuntimeAction)
      : [],
  };
}

export function normalizeRuntimeSource(input: unknown): RuntimeSourceConfig {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const mappings = Array.isArray(raw.mappings)
    ? raw.mappings
        .map((item) => {
          const mapping = (item && typeof item === "object" ? item : {}) as Record<
            string,
            unknown
          >;
          return {
            sourceKey:
              typeof mapping.sourceKey === "string" && mapping.sourceKey
                ? mapping.sourceKey
                : "value",
            variable: typeof mapping.variable === "string" ? mapping.variable : "",
            transform:
              typeof mapping.transform === "string" && mapping.transform
                ? mapping.transform
                : undefined,
          };
        })
        .filter((item) => item.variable)
    : [];
  return {
    id:
      typeof raw.id === "string" && raw.id ? raw.id : createRuntimeId("source"),
    type: typeof raw.type === "string" && raw.type ? raw.type : "local",
    enabled: raw.enabled !== false,
    config:
      raw.config && typeof raw.config === "object"
        ? (raw.config as RuntimeSourceConfig["config"])
        : {},
    mappings,
  };
}

const numberOr = (value: unknown, fallback: number, min?: number, max?: number) => {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  let result = num;
  if (min !== undefined) result = Math.max(min, result);
  if (max !== undefined) result = Math.min(max, result);
  return result;
};

export function normalizePageRuntime(input: unknown): PageRuntime {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  const runtime: PageRuntime = {
    variables: normalizeRuntimeVariables(raw.variables),
    events: normalizeRuntimeEvents(raw.events),
    watchers: Array.isArray(raw.watchers)
      ? raw.watchers.map(normalizeRuntimeWatcher)
      : [],
    sources: Array.isArray(raw.sources)
      ? raw.sources.map(normalizeRuntimeSource)
      : [],
    theme: THEMES.includes(raw.theme as RuntimeThemeName)
      ? (raw.theme as RuntimeThemeName)
      : "light",
    fit: FITS.includes(raw.fit as RuntimeFitMode)
      ? (raw.fit as RuntimeFitMode)
      : "contain",
  };
  return runtime;
}

export function normalizeRuntimeCarousel(input: unknown): Required<RuntimeCarouselConfig> {
  const raw = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;
  return {
    enabled: raw.enabled === true,
    intervalMs: Math.round(numberOr(raw.intervalMs, 5000, 1000, 600000)),
  };
}
