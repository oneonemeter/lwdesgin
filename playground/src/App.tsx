import { ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import { DesignerPage } from "../../src/shell/DesignerPage";

/** 单体组态应用入口。 */
export default function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <DesignerPage />
    </ConfigProvider>
  );
}
