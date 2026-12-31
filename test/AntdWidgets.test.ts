import dayjs from "dayjs";
import { afterEach, describe, expect, it } from "vitest";
import { createComponentValues } from "/@/components/attrs/schema/values";
import { setRuntimeMode } from "/@/utils/runtimeMode";
import { RuntimeStore } from "/@/runtime/store";
import { translate } from "/@/utils/translate";
import { interactionStyle } from "/@/plugins/antd/widgetRuntime";
import ScreenAlert from "/@/plugins/screen/alert";
import ScreenDataTable from "/@/plugins/screen/dataTable";
import {
  parseDataTableColumns,
  parseDataTableRows,
} from "/@/plugins/screen/dataTable/parse";
import Slider from "/@/plugins/form/slider";
import DatePicker from "/@/plugins/form/datePicker";
import {
  DATE_FORMAT,
  DATE_TIME_FORMAT,
  formatDateText,
  parseDateText,
  readRangeDateText,
  readSingleDateText,
  resolveDateFormat,
} from "/@/plugins/form/datePicker/dateValue";

afterEach(() => {
  setRuntimeMode(false);
});

describe("Ant Design 画布组件声明", () => {
  it("四个组件按分组与命名规范注册，并声明运行时主值字段", () => {
    const table = new ScreenDataTable();
    const alert = new ScreenAlert();
    const slider = new Slider();
    const datePicker = new DatePicker();

    expect(table.id).toBe("shape-screen-data-table");
    expect(alert.id).toBe("shape-screen-alert");
    expect(slider.id).toBe("shape-slider");
    expect(datePicker.id).toBe("shape-date-picker");

    expect(table.group).toBe(translate("plugins.screen"));
    expect(alert.group).toBe(translate("plugins.screen"));
    expect(slider.group).toBe(translate("plugins.form"));
    expect(datePicker.group).toBe(translate("plugins.form"));

    expect(table.runtime).toMatchObject({ valuePath: ["rows"], valueType: "any" });
    expect(alert.runtime).toMatchObject({
      valuePath: ["message"],
      valueType: "string",
    });
    expect(slider.runtime).toMatchObject({
      valuePath: ["value"],
      valueType: "number",
    });
    expect(datePicker.runtime).toMatchObject({
      valuePath: ["value"],
      valueType: "any",
    });
  });

  it("属性字段默认值覆盖文档配置，标签文案齐全", () => {
    const tableValues = createComponentValues(
      new ScreenDataTable().getResolvedFields()
    );
    expect(tableValues).toMatchObject({
      showHeader: true,
      autoScroll: false,
      speed: 30,
      rowHeight: 32,
      stripe: true,
      bordered: false,
      pagination: false,
      pageSize: 6,
      size: "middle",
      fontSize: 14,
    });
    expect(String(tableValues.columns)).toContain("设备|name");
    expect(String(tableValues.rows).split("\n")).toHaveLength(3);

    const alertValues = createComponentValues(
      new ScreenAlert().getResolvedFields()
    );
    expect(alertValues).toMatchObject({
      tone: "info",
      showIcon: true,
      border: true,
      fontSize: 14,
    });

    const sliderValues = createComponentValues(
      new Slider().getResolvedFields()
    );
    expect(sliderValues).toMatchObject({
      value: 30,
      min: 0,
      max: 100,
      step: 1,
      precision: 0,
      showValue: true,
      showTooltip: true,
    });

    const dateValues = createComponentValues(
      new DatePicker().getResolvedFields()
    );
    expect(dateValues).toMatchObject({
      range: true,
      showTime: false,
      size: "large",
      variant: "outlined",
      allowClear: true,
    });

    [
      ...new ScreenDataTable().getResolvedFields(),
      ...new ScreenAlert().getResolvedFields(),
      ...new Slider().getResolvedFields(),
      ...new DatePicker().getResolvedFields(),
    ].forEach((field) => {
      expect(field.label, field.key).toBeTruthy();
      field.options?.forEach((option) => {
        expect(option.label, `${field.key}:${option.value}`).toBeTruthy();
      });
    });
  });

  it("条件字段按当前值显隐", () => {
    const tableFields = new ScreenDataTable().getResolvedFields();
    const fieldOf = (key: string) =>
      tableFields.find((field) => field.key === key);
    expect(fieldOf("pageSize")?.visibleWhen?.({ pagination: false })).toBe(false);
    expect(fieldOf("pageSize")?.visibleWhen?.({ pagination: true })).toBe(true);
    expect(
      fieldOf("pageSize")?.visibleWhen?.({ pagination: true, autoScroll: true })
    ).toBe(false);
    expect(fieldOf("speed")?.visibleWhen?.({ autoScroll: false })).toBe(false);
    expect(fieldOf("speed")?.visibleWhen?.({ autoScroll: true })).toBe(true);
    expect(fieldOf("rowHeight")?.visibleWhen?.({ autoScroll: true })).toBe(true);
    expect(fieldOf("bordered")?.visibleWhen?.({ autoScroll: true })).toBe(false);
    expect(fieldOf("bordered")?.visibleWhen?.({ autoScroll: false })).toBe(true);
    expect(fieldOf("pagination")?.visibleWhen?.({ autoScroll: true })).toBe(
      false
    );

    const dateFields = new DatePicker().getResolvedFields();
    const placeholder = dateFields.find((field) => field.key === "placeholder");
    const startPlaceholder = dateFields.find(
      (field) => field.key === "startPlaceholder"
    );
    expect(placeholder?.visibleWhen?.({ range: false })).toBe(true);
    expect(placeholder?.visibleWhen?.({ range: true })).toBe(false);
    expect(startPlaceholder?.visibleWhen?.({ range: true })).toBe(true);
    expect(startPlaceholder?.visibleWhen?.({ range: false })).toBe(false);
  });

  it("设计态禁用交互，运行态恢复", () => {
    setRuntimeMode(false);
    expect(interactionStyle().pointerEvents).toBe("none");
    setRuntimeMode(true);
    expect(interactionStyle().pointerEvents).toBe("auto");
  });
});

describe("数据表格列与行解析", () => {
  it("列定义支持标题|字段|宽度|对齐，缺省字段回退标题", () => {
    const columns = parseDataTableColumns(
      "设备|name|120|center\n状态|status\n备注"
    );
    expect(columns).toEqual([
      { title: "设备", dataIndex: "name", width: 120, align: "center" },
      { title: "状态", dataIndex: "status" },
      { title: "备注", dataIndex: "备注" },
    ]);
    expect(parseDataTableColumns("")).toEqual([]);
  });

  it("对象数组行按 dataIndex 取值，类型统一转为字符串", () => {
    const columns = parseDataTableColumns("设备|name\n数值|value");
    const rows = parseDataTableRows(
      [{ name: "1#循环泵", value: 65, extra: "ignored" }, { name: "补水泵" }],
      columns
    );
    expect(rows).toEqual([
      { name: "1#循环泵", value: "65" },
      { name: "补水泵", value: "" },
    ]);
  });

  it("JSON 字符串与竖线文本行都按列顺序映射", () => {
    const columns = parseDataTableColumns("设备|name\n状态|status");
    expect(
      parseDataTableRows('[{"name":"主泵","status":"运行"}]', columns)
    ).toEqual([{ name: "主泵", status: "运行" }]);
    expect(
      parseDataTableRows("主泵|运行\n循环泵|停止", columns)
    ).toEqual([
      { name: "主泵", status: "运行" },
      { name: "循环泵", status: "停止" },
    ]);
  });

  it("滚动模式复用同一套列与行解析，超出行高时按行轮播", () => {
    const columns = parseDataTableColumns(
      "时间|time|90\n设备|device|110\n等级|level|60|center\n描述|message"
    );
    const rows = parseDataTableRows(
      "10:24:05|1# 循环泵|警告|电流偏高\n10:21:48|板式换热器|提示|温差偏离",
      columns
    );
    expect(columns).toEqual([
      { title: "时间", dataIndex: "time", width: 90 },
      { title: "设备", dataIndex: "device", width: 110 },
      { title: "等级", dataIndex: "level", width: 60, align: "center" },
      { title: "描述", dataIndex: "message" },
    ]);
    expect(rows).toEqual([
      {
        time: "10:24:05",
        device: "1# 循环泵",
        level: "警告",
        message: "电流偏高",
      },
      {
        time: "10:21:48",
        device: "板式换热器",
        level: "提示",
        message: "温差偏离",
      },
    ]);
  });

  it("列定义为空时，对象行保留原键，数组行使用 col0、col1", () => {
    expect(parseDataTableRows('[{"a":1,"b":2}]')).toEqual([
      { a: "1", b: "2" },
    ]);
    expect(parseDataTableRows("x|y")).toEqual([{ col0: "x", col1: "y" }]);
    expect(parseDataTableRows("")).toEqual([]);
  });
});

describe("日期选择值转换", () => {
  it("日期与日期时间格式随 showTime 切换", () => {
    expect(resolveDateFormat(false)).toBe(DATE_FORMAT);
    expect(resolveDateFormat(true)).toBe(DATE_TIME_FORMAT);
    expect(formatDateText(dayjs("2026-12-31 08:30:00"), false)).toBe(
      "2026-12-31"
    );
    expect(formatDateText(dayjs("2026-12-31 08:30:00"), true)).toBe(
      "2026-12-31 08:30:00"
    );
    expect(formatDateText(null, false)).toBe("");
  });

  it("非法日期文本解析为 undefined 而不抛错", () => {
    expect(parseDateText("")).toBeUndefined();
    expect(parseDateText("not-a-date")).toBeUndefined();
    expect(parseDateText("2026-12-31")?.isValid()).toBe(true);
  });

  it("范围值优先取绑定/选择后的数组，否则回退默认起止", () => {
    expect(
      readRangeDateText(["2026-12-01", "2026-12-31"], "2026-01-01", "2026-01-02")
    ).toEqual(["2026-12-01", "2026-12-31"]);
    expect(readRangeDateText("", "2026-01-01", "2026-01-02")).toEqual([
      "2026-01-01",
      "2026-01-02",
    ]);
    expect(readRangeDateText(["", ""], "2026-01-01", "2026-01-02")).toEqual([
      "",
      "",
    ]);
  });

  it("单日期只接受字符串值", () => {
    expect(readSingleDateText(" 2026-12-31 ")).toBe("2026-12-31");
    expect(readSingleDateText(["2026-12-31"])).toBe("");
    expect(readSingleDateText(undefined)).toBe("");
  });
});

describe("Antd 组件运行时联动", () => {
  function createNode(
    id: string,
    shape: string,
    values: Record<string, unknown>,
    runtime?: Record<string, unknown>
  ) {
    const data: Record<string, unknown> = {
      values,
      ...(runtime ? { runtime } : {}),
    };
    const node = {
      id,
      shape,
      data,
      getData: () => data,
      setData: (patch: Record<string, unknown>) => {
        Object.assign(data, patch);
      },
      attr: () => undefined,
      isNode: () => true,
    };
    return node;
  }

  function createGraph(nodes: ReturnType<typeof createNode>[]) {
    return {
      getCells: () => nodes,
      getCellById: (id: string) => nodes.find((node) => node.id === id) ?? null,
    };
  }

  it("滑动条双向绑定：读取变量并在写回时触发 change 事件", () => {
    const slider = new Slider();
    const node = createNode(
      "slider-1",
      slider.shape,
      { value: 30, baseFill: "transparent" },
      {
        bindings: [
          { id: "b1", target: "value", expression: "valve", mode: "twoWay" },
        ],
        events: [
          {
            id: "e1",
            type: "change",
            actions: [{ type: "setVar", target: "changed", value: "true" }],
          },
        ],
      }
    );
    const store = new RuntimeStore({
      graph: createGraph([node]),
      pageRuntime: {
        variables: [
          { key: "valve", type: "number", initial: 40 },
          { key: "changed", type: "boolean", initial: false },
        ],
      },
      resolveSpec: (shape) =>
        shape === slider.shape ? slider.runtime : undefined,
    });

    const base = { value: 30, baseFill: "transparent" };
    expect(store.resolveNodeState(node, base, slider.runtime).values.value).toBe(40);

    node.data.values = { value: 55, baseFill: "transparent" };
    store.handleNodeDataChange(node);
    expect(store.getVariable("valve")).toBe(55);
    expect(store.getVariable("changed")).toBe(true);
    store.stop();
  });

  it("日期范围可变数组表达式覆盖，双向变量写回数组", () => {
    const datePicker = new DatePicker();
    const node = createNode(
      "date-1",
      datePicker.shape,
      {
        range: true,
        value: "",
        start: "",
        end: "",
        baseFill: "transparent",
      },
      {
        bindings: [
          { id: "b1", target: "value", expression: "[qStart, qEnd]" },
        ],
      }
    );
    const store = new RuntimeStore({
      graph: createGraph([node]),
      pageRuntime: {
        variables: [
          { key: "qStart", type: "string", initial: "2026-12-01" },
          { key: "qEnd", type: "string", initial: "2026-12-31" },
        ],
      },
      resolveSpec: (shape) =>
        shape === datePicker.shape ? datePicker.runtime : undefined,
    });
    const base = { range: true, value: "", start: "", end: "" };
    expect(store.resolveNodeState(node, base, datePicker.runtime).values.value).toEqual([
      "2026-12-01",
      "2026-12-31",
    ]);
    store.stop();

    const node2 = createNode(
      "date-2",
      datePicker.shape,
      { range: true, value: "", start: "", end: "", baseFill: "transparent" },
      {
        bindings: [
          { id: "b2", target: "value", expression: "rangeVar", mode: "twoWay" },
        ],
      }
    );
    const store2 = new RuntimeStore({
      graph: createGraph([node2]),
      pageRuntime: {
        variables: [{ key: "rangeVar", type: "any", initial: ["", ""] }],
      },
      resolveSpec: (shape) =>
        shape === datePicker.shape ? datePicker.runtime : undefined,
    });
    node2.data.values = {
      range: true,
      value: ["2026-12-01", "2026-12-31"],
      start: "2026-12-01",
      end: "2026-12-31",
      baseFill: "transparent",
    };
    store2.handleNodeDataChange(node2);
    expect(store2.getVariable("rangeVar")).toEqual([
      "2026-12-01",
      "2026-12-31",
    ]);
    store2.stop();
  });
});
