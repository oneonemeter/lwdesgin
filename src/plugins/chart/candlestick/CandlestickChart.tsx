import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildCandlestickOption } from "../chartOptions";

export function CandlestickChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildCandlestickOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default CandlestickChart;
