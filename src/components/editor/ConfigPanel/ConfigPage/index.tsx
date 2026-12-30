import { memo } from "react";
import { Tabs } from "antd";
import intl from "react-intl-universal";
import { PageAttr } from "./pageAttr";

interface IndexProps {
    pageIndex: number;
}

const ConfigPage = memo((props: IndexProps) => {
    return (
        <Tabs
            defaultActiveKey="1"
            centered
            items={[
                {
                    key: "1",
                    label: intl.get("general.pageAttr"),
                    children: <PageAttr {...props}></PageAttr>,
                },
                // {
                //     key: "2",
                //     label: intl.get("general.commAttr"),
                //     children: <CommAttr></CommAttr>
                // },
                // {
                //     key: "3",
                //     label: intl.get("general.dataAttr"),
                //     children: <DataAttr></DataAttr>
                // }
            ]}
        />
    );
});
export { ConfigPage };
