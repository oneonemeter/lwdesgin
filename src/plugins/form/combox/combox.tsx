import React, { useEffect, useRef, useState } from "react";
import { Select } from "antd";

const { Option } = Select;
export const SelectCom = (props) => {
    const { data, node, position } = props;
    const [openOrNot, setOpenOrNot] = useState<boolean>(false);
    const openRef = useRef(false);
    const selectId = "select" + String(node.id);
    const nodeWidth = node.size().width;

    useEffect(() => {
        if (!openRef.current) return;
        openRef.current = false;
        setOpenOrNot(false);
        document.getElementById(selectId)?.blur();
    }, [position.x, position.y, selectId]);
    const child = data.valueArr?.map((item, idx) => {
        return (
            <Option value={item.underData} key={idx}>
                {item.name}
            </Option>
        );
    });

    useEffect(() => {
        node.size(nodeWidth, 50);
    }, [node, nodeWidth]);

    const handleChange = (value) => {
        const idx = data.valueArr.findIndex((item) => {
            if (item.underData == value) return true;
            else return false;
        });
        const res = Number(data.valueArr[idx].underData);

        node.setData({
            values: {
                data: {
                    ...data,
                    value: res,
                },
            },
        });
    };

    return (
        <Select
            style={{ width: "100%", position: "fixed" }}
            defaultValue={String(data.defaultItem.underData)}
            onChange={(value) => {
                handleChange(value);
            }}
            value={String(data.value)}
            id={selectId}
            key={node.id}
            onOpenChange={(open) => {
                openRef.current = open;
                setOpenOrNot(open);
            }}
            open={openOrNot}
        >
            {child}
        </Select>
    );
};
