import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildTreemapOption } from "../chartOptions";

export function TreemapChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildTreemapOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default TreemapChart;
