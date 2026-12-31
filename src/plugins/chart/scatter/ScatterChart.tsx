import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildScatterOption } from "../chartOptions";

export function ScatterChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildScatterOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default ScatterChart;
