import { ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import { DesignerPage } from "lwdesgin";

export default function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <DesignerPage />
    </ConfigProvider>
  );
}
