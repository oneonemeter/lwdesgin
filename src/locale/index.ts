import dayjs from "dayjs";
import intl from "react-intl-universal";

//中文
import zhLocale from "./lang/zh-cn";
import "dayjs/locale/zh-cn";
import antdZhCN from "antd/locale/zh_CN";

//英文
import enLocale from "./lang/en";
import antdEnUs from "antd/locale/en_US";
import type { Locale } from "antd/es/locale";
/**
 * 国际化入口：同步 react-intl-universal 与 antd / dayjs 语言包。
 */
class locale {
    private static _locale;
    name: string =
        (typeof localStorage !== "undefined" && localStorage.lang) || "zh-CN";

    private constructor() {
        intl.init({
            currentLocale: this.name,
            locales: {
                "zh-CN": zhLocale,
                "zh-cn": zhLocale,
                en: enLocale,
            },
        });
        this.use(this.name);
    }

    static intl() {
        if (this._locale == null) {
            this._locale = new locale();
        }
        return this._locale;
    }

    use(name: string): void {
        dayjs.locale(name);
        intl.load(this.getLocale() as LooseObject);
        if (typeof localStorage !== "undefined") {
            localStorage.setItem("lang", name);
        }
        this.name = name;
    }

    getLang() {
        return this.name;
    }

    getAntdLocale(): Locale {
        switch (this.name) {
            case "en":
                return antdEnUs;
            case "zh-cn":
            case "zh-CN":
            default:
                return antdZhCN;
        }
    }

    private getLocale(): Record<string, string> {
        switch (this.name) {
            case "en": {
                return enLocale;
            }
            case "zh-cn":
            case "zh-CN": {
                return zhLocale;
            }
            default:
                return zhLocale;
        }
    }
}

export default locale;
