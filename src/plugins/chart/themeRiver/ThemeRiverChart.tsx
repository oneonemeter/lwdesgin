import { useMemo } from "react";
import { EChart } from "../common/EChart";
import { buildThemeRiverOption } from "../chartOptions";

export function ThemeRiverChart({ values }: { values: LooseObject }) {
  const option = useMemo(() => buildThemeRiverOption(values), [values]);
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <EChart option={option} notMerge />
    </div>
  );
}

export default ThemeRiverChart;
