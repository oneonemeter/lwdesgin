import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildFunnelOption } from "../chartOptions";

export function Funnelplot({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildFunnelOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default Funnelplot;
