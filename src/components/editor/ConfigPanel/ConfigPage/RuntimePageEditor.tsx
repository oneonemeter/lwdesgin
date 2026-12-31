import { useEffect, useState } from "react";
import { Button, Input, InputNumber, Select, Switch, Tag } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import EditorGraph from "../../graph";
import type {
  PageRuntime,
  RuntimeCarouselConfig,
  RuntimeEvent,
  RuntimeFitMode,
  RuntimeSourceConfig,
  RuntimeThemeName,
  RuntimeVariable,
  RuntimeVariableScope,
  RuntimeVariableType,
  RuntimeWatcher,
} from "/@/runtime/types";
import {
  createRuntimeId,
  normalizePageRuntime,
  normalizeRuntimeCarousel,
} from "/@/runtime/normalize";
import { translate } from "/@/utils/translate";
import {
  ActionsEditor,
  EventsEditor,
  SectionTitle,
} from "../runtime/RuntimeEditors";

interface RuntimePageEditorProps {
  pageIndex: number;
}

const VARIABLE_TYPES: RuntimeVariableType[] = ["string", "number", "boolean", "any"];
const VARIABLE_SCOPES: RuntimeVariableScope[] = ["page", "global", "session"];
const THEMES: RuntimeThemeName[] = ["dark", "light", "industrial"];
const FITS: RuntimeFitMode[] = ["contain", "stretch"];
const PATTERNS = ["sine", "ramp", "random", "step", "toggle", "constant"];

function emptyRuntime(): PageRuntime {
  return {
    variables: [],
    events: [],
    watchers: [],
    sources: [],
    theme: "light",
    fit: "contain",
  };
}

function readPageRuntime(pageIndex: number): PageRuntime {
  const page = EditorGraph.appConfig?.pages?.[pageIndex];
  return page?.runtime ? normalizePageRuntime(page.runtime) : emptyRuntime();
}

function readCarousel(): Required<RuntimeCarouselConfig> {
  return normalizeRuntimeCarousel(EditorGraph.appConfig?.options?.carousel);
}

function nextVariableKey(variables: RuntimeVariable[]): string {
  const used = new Set(variables.map((item) => item.key));
  let index = variables.length + 1;
  let key = `var${index}`;
  while (used.has(key)) {
    index += 1;
    key = `var${index}`;
  }
  return key;
}

/**
 * 页面“数据与交互”页签：
 * 变量、页面事件、变量监听、模拟数据源、主题 / 适配 / 轮播设置。
 */
export function RuntimePageEditor({ pageIndex }: RuntimePageEditorProps) {
  const [runtime, setRuntime] = useState<PageRuntime>(() =>
    readPageRuntime(pageIndex)
  );
  const [carousel, setCarousel] = useState<Required<RuntimeCarouselConfig>>(() =>
    readCarousel()
  );

  useEffect(() => {
    setRuntime(readPageRuntime(pageIndex));
  }, [pageIndex]);

  const commit = (next: PageRuntime) => {
    setRuntime(next);
    const page = EditorGraph.appConfig?.pages?.[pageIndex];
    if (page) page.runtime = next;
  };

  const commitCarousel = (next: Required<RuntimeCarouselConfig>) => {
    setCarousel(next);
    const config = EditorGraph.appConfig;
    if (!config) return;
    config.options = {
      ...(config.options ?? {}),
      carousel: next,
    };
  };

  const variables = runtime.variables ?? [];
  const events = runtime.events ?? [];
  const watchers = runtime.watchers ?? [];
  const sources = runtime.sources ?? [];

  const updateVariable = (index: number, patch: Partial<RuntimeVariable>) => {
    commit({
      ...runtime,
      variables: variables.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    });
  };

  const addVariable = () => {
    commit({
      ...runtime,
      variables: [
        ...variables,
        {
          key: nextVariableKey(variables),
          type: "string",
          initial: "",
          scope: "page",
        },
      ],
    });
  };

  const updateWatcher = (index: number, patch: Partial<RuntimeWatcher>) => {
    commit({
      ...runtime,
      watchers: watchers.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    });
  };

  const addWatcher = () => {
    commit({
      ...runtime,
      watchers: [
        ...watchers,
        { id: createRuntimeId("watch"), variable: "", actions: [] },
      ],
    });
  };

  const updateSource = (index: number, patch: Partial<RuntimeSourceConfig>) => {
    commit({
      ...runtime,
      sources: sources.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    });
  };

  const addSource = () => {
    commit({
      ...runtime,
      sources: [
        ...sources,
        {
          id: createRuntimeId("source"),
          type: "simulate",
          enabled: true,
          config: {
            intervalMs: 1000,
            pattern: "sine",
            min: 0,
            max: 100,
            period: 10,
            value: 0,
          },
          mappings: [{ sourceKey: "value", variable: "" }],
        },
      ],
    });
  };

  const labelStyle = { fontSize: 12, color: "#666" } as const;
  const boxStyle = {
    border: "1px solid #ececec",
    borderRadius: 6,
    padding: 6,
    display: "flex",
    flexDirection: "column" as const,
    gap: 4,
    background: "var(--lw-panel-bg-soft)",
  };

  return (
    <div
      style={{
        width: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: "8px 12px 16px",
      }}
    >
      <div style={{ color: "#888", fontSize: 12, lineHeight: 1.5 }}>
        {translate("runtime.page.hint")}
      </div>

      <SectionTitle>{translate("runtime.page.variables")}</SectionTitle>
      {variables.length === 0 ? (
        <div style={{ color: "#999", fontSize: 12 }}>
          {translate("runtime.page.noVariables")}
        </div>
      ) : null}
      {variables.map((variable, index) => (
        <div key={index} style={boxStyle}>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <Tag style={{ margin: 0 }}>{index + 1}</Tag>
            <Input
              size="small"
              value={variable.key ?? ""}
              placeholder={translate("runtime.variable.keyPlaceholder")}
              onChange={(event) => updateVariable(index, { key: event.target.value })}
            />
            <Input
              size="small"
              value={variable.label ?? ""}
              placeholder={translate("runtime.variable.labelPlaceholder")}
              onChange={(event) =>
                updateVariable(index, { label: event.target.value })
              }
            />
            <Button
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() =>
                commit({
                  ...runtime,
                  variables: variables.filter((_, idx) => idx !== index),
                })
              }
            />
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <Select
              size="small"
              style={{ width: 86 }}
              value={variable.type ?? "string"}
              options={VARIABLE_TYPES.map((type) => ({
                value: type,
                label: translate(`runtime.variable.type.${type}`),
              }))}
              onChange={(type) => updateVariable(index, { type })}
            />
            <Select
              size="small"
              style={{ width: 86 }}
              value={variable.scope ?? "page"}
              options={VARIABLE_SCOPES.map((scope) => ({
                value: scope,
                label: translate(`runtime.variable.scope.${scope}`),
              }))}
              onChange={(scope) => updateVariable(index, { scope })}
            />
            <Input
              size="small"
              value={variable.initial == null ? "" : String(variable.initial)}
              placeholder={translate("runtime.variable.initialPlaceholder")}
              onChange={(event) =>
                updateVariable(index, { initial: event.target.value })
              }
            />
          </div>
        </div>
      ))}
      <Button size="small" icon={<PlusOutlined />} onClick={addVariable}>
        {translate("runtime.page.addVariable")}
      </Button>

      <SectionTitle>{translate("runtime.page.events")}</SectionTitle>
      <EventsEditor
        events={events}
        allowedTypes={["load", "leave"]}
        onChange={(nextEvents: RuntimeEvent[]) =>
          commit({ ...runtime, events: nextEvents })
        }
      />

      <SectionTitle>{translate("runtime.page.watchers")}</SectionTitle>
      {watchers.length === 0 ? (
        <div style={{ color: "#999", fontSize: 12 }}>
          {translate("runtime.page.noWatchers")}
        </div>
      ) : null}
      {watchers.map((watcher, index) => (
        <div key={watcher.id ?? index} style={boxStyle}>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <Input
              size="small"
              value={watcher.variable}
              placeholder={translate("runtime.watcher.variablePlaceholder")}
              onChange={(event) =>
                updateWatcher(index, { variable: event.target.value })
              }
            />
            <Input
              size="small"
              value={watcher.condition ?? ""}
              placeholder={translate("runtime.watcher.conditionPlaceholder")}
              onChange={(event) =>
                updateWatcher(index, { condition: event.target.value })
              }
            />
            <Button
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() =>
                commit({
                  ...runtime,
                  watchers: watchers.filter((_, idx) => idx !== index),
                })
              }
            />
          </div>
          <ActionsEditor
            actions={watcher.actions}
            onChange={(actions) => updateWatcher(index, { actions })}
          />
        </div>
      ))}
      <Button size="small" icon={<PlusOutlined />} onClick={addWatcher}>
        {translate("runtime.page.addWatcher")}
      </Button>

      <SectionTitle>{translate("runtime.page.sources")}</SectionTitle>
      {sources.length === 0 ? (
        <div style={{ color: "#999", fontSize: 12 }}>
          {translate("runtime.page.noSources")}
        </div>
      ) : null}
      {sources.map((source, index) => {
        const config = source.config ?? {};
        const mapping = source.mappings?.[0] ?? { sourceKey: "value", variable: "" };
        const isSimulate = source.type === "simulate";
        return (
          <div key={source.id ?? index} style={boxStyle}>
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <Input
                size="small"
                value={source.id}
                placeholder={translate("runtime.source.idPlaceholder")}
                onChange={(event) =>
                  updateSource(index, { id: event.target.value })
                }
              />
              <Select
                size="small"
                style={{ width: 106 }}
                value={source.type}
                options={[
                  { value: "simulate", label: translate("runtime.source.type.simulate") },
                  { value: "local", label: translate("runtime.source.type.local") },
                ]}
                onChange={(type) => updateSource(index, { type })}
              />
              <Switch
                size="small"
                checked={source.enabled !== false}
                onChange={(enabled) => updateSource(index, { enabled })}
              />
              <Button
                size="small"
                type="text"
                danger
                icon={<DeleteOutlined />}
                onClick={() =>
                  commit({
                    ...runtime,
                    sources: sources.filter((_, idx) => idx !== index),
                  })
                }
              />
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <Input
                size="small"
                value={mapping.variable}
                placeholder={translate("runtime.source.variablePlaceholder")}
                onChange={(event) =>
                  updateSource(index, {
                    mappings: [
                      { ...mapping, variable: event.target.value },
                      ...(source.mappings?.slice(1) ?? []),
                    ],
                  })
                }
              />
              <Input
                size="small"
                value={mapping.sourceKey}
                placeholder={translate("runtime.source.keyPlaceholder")}
                onChange={(event) =>
                  updateSource(index, {
                    mappings: [
                      { ...mapping, sourceKey: event.target.value },
                      ...(source.mappings?.slice(1) ?? []),
                    ],
                  })
                }
              />
            </div>
            {isSimulate && (
              <>
                <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                  <span style={labelStyle}>{translate("runtime.source.pattern")}</span>
                  <Select
                    size="small"
                    style={{ width: 96 }}
                    value={config.pattern ?? "sine"}
                    options={PATTERNS.map((pattern) => ({
                      value: pattern,
                      label: translate(`runtime.source.pattern.${pattern}`),
                    }))}
                    onChange={(pattern) =>
                      updateSource(index, { config: { ...config, pattern } })
                    }
                  />
                  <span style={labelStyle}>{translate("runtime.source.interval")}</span>
                  <InputNumber
                    size="small"
                    min={100}
                    step={100}
                    style={{ width: 84 }}
                    value={Number(config.intervalMs ?? 1000)}
                    onChange={(value) =>
                      updateSource(index, {
                        config: { ...config, intervalMs: Number(value ?? 1000) },
                      })
                    }
                  />
                </div>
                <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                  <span style={labelStyle}>{translate("runtime.source.min")}</span>
                  <InputNumber
                    size="small"
                    style={{ width: 74 }}
                    value={Number(config.min ?? 0)}
                    onChange={(value) =>
                      updateSource(index, {
                        config: { ...config, min: Number(value ?? 0) },
                      })
                    }
                  />
                  <span style={labelStyle}>{translate("runtime.source.max")}</span>
                  <InputNumber
                    size="small"
                    style={{ width: 74 }}
                    value={Number(config.max ?? 100)}
                    onChange={(value) =>
                      updateSource(index, {
                        config: { ...config, max: Number(value ?? 100) },
                      })
                    }
                  />
                  <span style={labelStyle}>{translate("runtime.source.period")}</span>
                  <InputNumber
                    size="small"
                    min={1}
                    style={{ width: 64 }}
                    value={Number(config.period ?? 10)}
                    onChange={(value) =>
                      updateSource(index, {
                        config: { ...config, period: Number(value ?? 10) },
                      })
                    }
                  />
                </div>
              </>
            )}
          </div>
        );
      })}
      <Button size="small" icon={<PlusOutlined />} onClick={addSource}>
        {translate("runtime.page.addSource")}
      </Button>

      <SectionTitle>{translate("runtime.page.screen")}</SectionTitle>
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <span style={labelStyle}>{translate("runtime.page.theme")}</span>
        <Select
          size="small"
          style={{ width: 104 }}
          value={runtime.theme ?? "light"}
          options={THEMES.map((theme) => ({
            value: theme,
            label: translate(`runtime.theme.${theme}`),
          }))}
          onChange={(theme) => commit({ ...runtime, theme })}
        />
        <span style={labelStyle}>{translate("runtime.page.fit")}</span>
        <Select
          size="small"
          style={{ width: 110 }}
          value={runtime.fit ?? "contain"}
          options={FITS.map((fit) => ({
            value: fit,
            label: translate(`runtime.fit.${fit}`),
          }))}
          onChange={(fit) => commit({ ...runtime, fit })}
        />
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <span style={labelStyle}>{translate("runtime.page.carousel")}</span>
        <Switch
          size="small"
          checked={carousel.enabled}
          onChange={(enabled) => commitCarousel({ ...carousel, enabled })}
        />
        <span style={labelStyle}>{translate("runtime.page.carouselInterval")}</span>
        <InputNumber
          size="small"
          min={1000}
          step={500}
          style={{ width: 92 }}
          value={carousel.intervalMs}
          onChange={(value) =>
            commitCarousel({ ...carousel, intervalMs: Number(value ?? 5000) })
          }
        />
      </div>
    </div>
  );
}

export default RuntimePageEditor;
