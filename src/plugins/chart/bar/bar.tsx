import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildBarOption } from "../chartOptions";

export function Bar({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildBarOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default Bar;
