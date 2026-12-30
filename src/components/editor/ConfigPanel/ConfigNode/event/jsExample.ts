
import { translate } from "/@/utils/translate";
export interface Iexample {
    name: string;
    link: string;
    writeLink: string | undefined;
    needWrite: boolean;
    value: (link: string, writeLink?: string) => string;
}
export const jsExample: Iexample[] = [
    {
        name: translate("event.example.changeNodeStyle"),
        link: "",
        writeLink: "",
        needWrite: false,
        value() {
            return translate("event.example.sampleCode");
        },
    },
];
