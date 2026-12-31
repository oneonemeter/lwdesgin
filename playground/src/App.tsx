import { useState } from "react";
import { DesignerPage } from "../../src/shell/DesignerPage";
import ScreenDemo from "./screen-demo/ScreenDemo";

/** 单体组态应用入口：设计器与示例大屏之间切换。 */
export default function App() {
  const [view, setView] = useState<"designer" | "demo">("designer");

  if (view === "demo") {
    return <ScreenDemo onBack={() => setView("designer")} />;
  }
  return <DesignerPage onOpenDemo={() => setView("demo")} />;
}
