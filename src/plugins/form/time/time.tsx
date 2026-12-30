import { useEffect, useState } from "react";
import { translate } from "/@/utils/translate";
import dayjs from "dayjs";
interface Ivalues {
    fontSize: number;
    fontColor: string;
}
interface IProps {
    values: Ivalues;
}
const TimeNow = (props: IProps) => {
    const { fontSize, fontColor } = props.values;
    const [time, setTime] = useState(dayjs());

    useEffect(() => {
        setInterval(() => {
            setTime(dayjs());
        }, 1000);
    }, []);

    return (
        <div
            style={{
                fontSize: `${fontSize}px`,
                color: fontColor,
                position: "fixed",
            }}
        >
            {translate("form.time.now")}
            {time.format("YYYY-MM-DD HH:mm:ss")}
        </div>
    );
};

export { TimeNow };
