import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildRadarOption } from "../chartOptions";

export function Radar({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildRadarOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default Radar;
