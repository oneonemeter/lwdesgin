import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildLineOption } from "../chartOptions";

export function Line({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildLineOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default Line;
