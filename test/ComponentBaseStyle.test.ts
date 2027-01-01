import { describe, expect, it } from "vitest";
import { BASE_STYLE_KEYS } from "/@/components/attrs/schema/baseStyle";
import { createComponentValues } from "/@/components/attrs/schema/values";
// 表单组件
import { Buttons } from "/@/plugins/form/button";
import { Combox } from "/@/plugins/form/combox";
import { DatePicker } from "/@/plugins/form/datePicker";
import { EditNumInput } from "/@/plugins/form/editNumInput";
import { Image } from "/@/plugins/form/img";
import { IndicatorLight } from "/@/plugins/form/indicatorLight";
import { Slider } from "/@/plugins/form/slider";
import { SlideShow } from "/@/plugins/form/slideshow";
import { Onoff } from "/@/plugins/form/switch";
import { TextBox } from "/@/plugins/form/textbox";
// 大屏组件
import { ScreenAlert } from "/@/plugins/screen/alert";
import { ScreenClock } from "/@/plugins/screen/clock";
import { ScreenDataTable } from "/@/plugins/screen/dataTable";
import { ScreenIframe } from "/@/plugins/screen/iframe";
import { ScreenKpi } from "/@/plugins/screen/kpi";
import { ScreenMarquee } from "/@/plugins/screen/marquee";
import { ScreenPanelCard } from "/@/plugins/screen/panelCard";
import { ScreenProgressBar } from "/@/plugins/screen/progressBar";
import { ScreenRichText } from "/@/plugins/screen/richText";
import { ScreenStatusTag } from "/@/plugins/screen/statusTag";
import { ScreenTitleBar } from "/@/plugins/screen/titleBar";
import { ScreenVideo } from "/@/plugins/screen/video";
// 图表组件
import { Barchart } from "/@/plugins/chart/bar";
import { CandlestickChartPlugin } from "/@/plugins/chart/candlestick";
import { Dishchart } from "/@/plugins/chart/dashboard";
import { Funnelplotchart } from "/@/plugins/chart/funnelplot";
import { HeatmapChartPlugin } from "/@/plugins/chart/heatmap";
import { Linechart } from "/@/plugins/chart/line";
import { PictorialBarChartPlugin } from "/@/plugins/chart/pictorialBar";
import { Piechart } from "/@/plugins/chart/pie";
import { Radarchart } from "/@/plugins/chart/radar";
import { SankeyChartPlugin } from "/@/plugins/chart/sankey";
import { ScatterChartPlugin } from "/@/plugins/chart/scatter";
import { SunburstChartPlugin } from "/@/plugins/chart/sunburst";
import { ThemeRiverChartPlugin } from "/@/plugins/chart/themeRiver";
import { TreemapChartPlugin } from "/@/plugins/chart/treemap";
// 3D 组件
import { Chiller } from "/@/plugins/3d/chiller";
import { Viewport3D } from "/@/plugins/3d/viewport3d";
// 基础图形
import { ArrowDown } from "/@/plugins/basic/arrow/arrowdown";
import { Circle } from "/@/plugins/basic/circle";
import { Diamond } from "/@/plugins/basic/diamond";
import { Ellipse } from "/@/plugins/basic/ellipse";
import { Pentagon } from "/@/plugins/basic/pentagon";
import { Polygon } from "/@/plugins/basic/polygon";
import { Rect } from "/@/plugins/basic/rect";
import { Trapezoid } from "/@/plugins/basic/trapezoid";
import { Triangle } from "/@/plugins/basic/triangle";

const ALL_COMPONENTS: { make: () => { getResolvedFields: () => { key: string }[] }; label: string }[] = [
  { make: () => new Buttons(), label: "form/button" },
  { make: () => new Combox(), label: "form/combox" },
  { make: () => new DatePicker(), label: "form/datePicker" },
  { make: () => new EditNumInput(), label: "form/editNumInput" },
  { make: () => new Image(), label: "form/img" },
  { make: () => new IndicatorLight(), label: "form/indicatorLight" },
  { make: () => new Slider(), label: "form/slider" },
  { make: () => new SlideShow(), label: "form/slideshow" },
  { make: () => new Onoff(), label: "form/switch" },
  { make: () => new TextBox(), label: "form/textbox" },
  { make: () => new ScreenAlert(), label: "screen/alert" },
  { make: () => new ScreenClock(), label: "screen/clock" },
  { make: () => new ScreenDataTable(), label: "screen/dataTable" },
  { make: () => new ScreenIframe(), label: "screen/iframe" },
  { make: () => new ScreenKpi(), label: "screen/kpi" },
  { make: () => new ScreenMarquee(), label: "screen/marquee" },
  { make: () => new ScreenPanelCard(), label: "screen/panelCard" },
  { make: () => new ScreenProgressBar(), label: "screen/progressBar" },
  { make: () => new ScreenRichText(), label: "screen/richText" },
  { make: () => new ScreenStatusTag(), label: "screen/statusTag" },
  { make: () => new ScreenTitleBar(), label: "screen/titleBar" },
  { make: () => new ScreenVideo(), label: "screen/video" },
  { make: () => new Barchart(), label: "chart/bar" },
  { make: () => new CandlestickChartPlugin(), label: "chart/candlestick" },
  { make: () => new Dishchart(), label: "chart/dashboard" },
  { make: () => new Funnelplotchart(), label: "chart/funnelplot" },
  { make: () => new HeatmapChartPlugin(), label: "chart/heatmap" },
  { make: () => new Linechart(), label: "chart/line" },
  { make: () => new PictorialBarChartPlugin(), label: "chart/pictorialBar" },
  { make: () => new Piechart(), label: "chart/pie" },
  { make: () => new Radarchart(), label: "chart/radar" },
  { make: () => new SankeyChartPlugin(), label: "chart/sankey" },
  { make: () => new ScatterChartPlugin(), label: "chart/scatter" },
  { make: () => new SunburstChartPlugin(), label: "chart/sunburst" },
  { make: () => new ThemeRiverChartPlugin(), label: "chart/themeRiver" },
  { make: () => new TreemapChartPlugin(), label: "chart/treemap" },
  { make: () => new Chiller(), label: "3d/chiller" },
  { make: () => new Viewport3D(), label: "3d/viewport3d" },
  { make: () => new ArrowDown(), label: "basic/arrow" },
  { make: () => new Circle(), label: "basic/circle" },
  { make: () => new Diamond(), label: "basic/diamond" },
  { make: () => new Ellipse(), label: "basic/ellipse" },
  { make: () => new Pentagon(), label: "basic/pentagon" },
  { make: () => new Polygon(), label: "basic/polygon" },
  { make: () => new Rect(), label: "basic/rect" },
  { make: () => new Trapezoid(), label: "basic/trapezoid" },
  { make: () => new Triangle(), label: "basic/triangle" },
];

describe("全组件基础样式与数据属性", () => {
  it("每个组件都注入完整的基础样式字段，且排在数据字段之前", () => {
    const problems: string[] = [];
    for (const { make, label } of ALL_COMPONENTS) {
      const keys = make().getResolvedFields().map((field) => field.key);
      for (const baseKey of BASE_STYLE_KEYS) {
        if (!keys.includes(baseKey)) problems.push(`${label} 缺少 ${baseKey}`);
      }
      const firstDataIndex = keys.findIndex((key) => !BASE_STYLE_KEYS.includes(key));
      if (firstDataIndex !== -1) {
        const before = keys.slice(0, firstDataIndex);
        for (const baseKey of BASE_STYLE_KEYS) {
          if (!before.includes(baseKey)) {
            problems.push(`${label} 基础样式字段未全部前置`);
            break;
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("数据属性字段不与基础样式字段冲突，且无重复声明", () => {
    const problems: string[] = [];
    for (const { make, label } of ALL_COMPONENTS) {
      const keys = make().getResolvedFields().map((field) => field.key);
      const dataKeys = keys.filter((key) => !BASE_STYLE_KEYS.includes(key));
      const duplicated = dataKeys.find(
        (key, index) => dataKeys.indexOf(key) !== index
      );
      if (duplicated) problems.push(`${label} 数据字段重复: ${duplicated}`);
      const conflict = dataKeys.find((key) => BASE_STYLE_KEYS.includes(key));
      if (conflict) problems.push(`${label} 数据字段覆盖基础样式: ${conflict}`);
    }
    expect(problems).toEqual([]);
  });

  it("每个组件的默认 values 均含基础样式默认值，可正常生成", () => {
    const problems: string[] = [];
    for (const { make, label } of ALL_COMPONENTS) {
      const fields = make().getResolvedFields();
      let values: Record<string, unknown>;
      try {
        values = createComponentValues(fields as never);
      } catch (error) {
        problems.push(`${label} createComponentValues 异常: ${String(error)}`);
        continue;
      }
      if (values.baseFill !== "transparent") {
        problems.push(`${label} baseFill 默认值异常: ${String(values.baseFill)}`);
      }
      if (values.baseOpacity !== 100) {
        problems.push(`${label} baseOpacity 默认值异常: ${String(values.baseOpacity)}`);
      }
    }
    expect(problems).toEqual([]);
  });
});
