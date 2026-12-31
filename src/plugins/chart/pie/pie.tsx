import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildPieOption } from "../chartOptions";

export function Pie({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildPieOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default Pie;
