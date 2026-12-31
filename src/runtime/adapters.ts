import type {
  RuntimeDataSourceAdapter,
  RuntimeSourceConfig,
  RuntimeSourceHost,
  SimulatePattern,
} from "./types";

type AdapterFactory = () => RuntimeDataSourceAdapter;

const adapterRegistry = new Map<string, AdapterFactory>();

/**
 * 注册数据源适配器（商业版可注册 http / websocket / mqtt 等实现）。
 * 开源版仅内置 local 与 simulate。
 */
export function registerDataSourceAdapter(type: string, factory: AdapterFactory) {
  if (!type || typeof factory !== "function") return;
  adapterRegistry.set(type, factory);
}

export function createDataSourceAdapter(type: string) {
  const factory = adapterRegistry.get(type);
  return factory ? factory() : null;
}

export function getDataSourceAdapterTypes(): string[] {
  return Array.from(adapterRegistry.keys());
}

const round2 = (value: number) => Math.round(value * 100) / 100;

interface SimulateOptions {
  intervalMs: number;
  pattern: SimulatePattern;
  min: number;
  max: number;
  period: number;
  value: number;
}

function parseSimulateOptions(
  config: RuntimeSourceConfig["config"]
): SimulateOptions {
  const raw = config ?? {};
  const interval = Number(raw.intervalMs);
  const min = Number(raw.min);
  const max = Number(raw.max);
  const period = Number(raw.period);
  const value = Number(raw.value);
  const pattern = (raw.pattern ?? "sine") as SimulatePattern;
  return {
    intervalMs: Number.isFinite(interval)
      ? Math.max(100, Math.round(interval))
      : 1000,
    pattern:
      pattern === "constant" ||
      pattern === "sine" ||
      pattern === "ramp" ||
      pattern === "random" ||
      pattern === "step" ||
      pattern === "toggle"
        ? pattern
        : "sine",
    min: Number.isFinite(min) ? min : 0,
    max: Number.isFinite(max) ? max : 100,
    period: Number.isFinite(period) && period > 0 ? period : 10,
    value: Number.isFinite(value) ? value : 0,
  };
}

function sampleSimulateValue(
  options: SimulateOptions,
  tick: number,
  phase: number
): unknown {
  const { pattern, min, max, period, value } = options;
  const span = max - min;
  switch (pattern) {
    case "constant":
      return value;
    case "sine": {
      const angle = (2 * Math.PI * tick) / period + phase;
      return round2(min + span * (0.5 + 0.5 * Math.sin(angle)));
    }
    case "ramp": {
      const progress = (tick % period) / period;
      return round2(min + span * progress);
    }
    case "random":
      return round2(min + span * Math.random());
    case "step": {
      const segment = Math.floor(tick / Math.max(1, period / 2));
      const ratio = segment % 2 === 0 ? 0.25 : 0.75;
      return round2(min + span * ratio);
    }
    case "toggle":
      return tick % 2 === 1;
    default:
      return value;
  }
}

/** 本地适配器：不主动产生数据，调试面板或 callSource 可写入 */
class LocalAdapter implements RuntimeDataSourceAdapter {
  readonly type = "local";

  connect() {
    // 由调试面板或 callSource 驱动，无需连接动作
  }

  disconnect() {
    // 无需清理
  }

  write(
    host: RuntimeSourceHost,
    source: RuntimeSourceConfig,
    sourceKey: string,
    value: unknown
  ) {
    const mapping = source.mappings?.find((item) => item.sourceKey === sourceKey);
    if (mapping) host.setVariable(mapping.variable, value, { sourceId: source.id });
  }
}

/** 模拟数据源：按固定周期生成正弦、阶梯、随机、开关等数据 */
class SimulateAdapter implements RuntimeDataSourceAdapter {
  readonly type = "simulate";
  private timer: ReturnType<typeof setInterval> | null = null;
  private source: RuntimeSourceConfig | null = null;
  private host: RuntimeSourceHost | null = null;

  connect(host: RuntimeSourceHost, source: RuntimeSourceConfig) {
    this.disconnect();
    this.host = host;
    this.source = source;
    const options = parseSimulateOptions(source.config);
    let tick = 0;
    const mappings = source.mappings ?? [];
    const run = () => {
      if (!this.host || !this.source) return;
      mappings.forEach((mapping, index) => {
        const phase = mappings.length > 0 ? (index / mappings.length) * Math.PI * 2 : 0;
        const raw = sampleSimulateValue(options, tick, phase);
        let value = raw;
        if (mapping.transform) {
          const result = host.evaluate(mapping.transform, { $value: raw });
          if (result !== undefined) value = result;
        }
        host.setVariable(mapping.variable, value, {
          sourceId: source.id,
          quality: "good",
        });
      });
      tick += 1;
    };
    run();
    this.timer = setInterval(run, options.intervalMs);
  }

  disconnect() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.source = null;
    this.host = null;
  }

  write(
    host: RuntimeSourceHost,
    source: RuntimeSourceConfig,
    sourceKey: string,
    value: unknown
  ) {
    const mapping = source.mappings?.find((item) => item.sourceKey === sourceKey);
    if (mapping) host.setVariable(mapping.variable, value, { sourceId: source.id });
  }
}

registerDataSourceAdapter("local", () => new LocalAdapter());
registerDataSourceAdapter("simulate", () => new SimulateAdapter());
