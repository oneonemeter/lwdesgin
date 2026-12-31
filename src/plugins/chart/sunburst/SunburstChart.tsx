import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildSunburstOption } from "../chartOptions";

export function SunburstChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildSunburstOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default SunburstChart;
