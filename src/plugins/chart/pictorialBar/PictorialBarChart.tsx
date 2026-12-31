import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildPictorialBarOption } from "../chartOptions";

export function PictorialBarChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildPictorialBarOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default PictorialBarChart;
