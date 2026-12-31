import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildHeatmapOption } from "../chartOptions";

export function HeatmapChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildHeatmapOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default HeatmapChart;
