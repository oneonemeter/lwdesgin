import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildSankeyOption } from "../chartOptions";

export function SankeyChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildSankeyOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default SankeyChart;
