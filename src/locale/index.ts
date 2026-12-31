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

    /** 语言变更订阅者集合，供 React 组件通过 useSyncExternalStore 订阅 */
    private listeners = new Set<() => void>();

    /** 订阅语言切换，返回取消订阅函数（箭头属性保证引用稳定） */
    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    /** 通知所有订阅者界面语言已变化 */
    private notify() {
        this.listeners.forEach((listener) => listener());
    }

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
        const target = name === "en" ? "en" : "zh-CN";
        this.name = target;
        dayjs.locale(target === "en" ? "en" : "zh-cn");
        // 用 init 重新指定 currentLocale，切换语言后 intl.get 立即读取新语言
        intl.init({
            currentLocale: target,
            locales: {
                "zh-CN": zhLocale,
                "zh-cn": zhLocale,
                en: enLocale,
            },
        });
        if (typeof localStorage !== "undefined") {
            localStorage.setItem("lang", target);
        }
        this.notify();
    }

    getLang = () => {
        return this.name;
    };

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
