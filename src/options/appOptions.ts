import type { PageRuntime } from "/@/runtime/types";

type TitlePostion = "Left" | "Center";

export interface Page {
    title: string;
    pageData: LooseObject;
    options?: LooseObject;
    scale?: boolean;
    pageDailog?: LooseObject;
    /** 页面可操作运行时配置：变量、页面事件、监听、模拟数据源、主题与适配方式 */
    runtime?: PageRuntime;
}

export interface PageDailog {
    titleFontColor: string;
    titlePosition: TitlePostion;
    headerBlackgroudColor: string;
}

export interface Resolution {
    //0表示自定义，1表示自适应，剩余未其他分辨率
    type: number;
    width: number;
    height: number;
}

export interface AppConfigMin {
    uuid: string;
    title: string;
    icon?: string;
    belong?: number;
    pages: { title: string }[];
}

export interface AppConfig {
    uuid: string;
    title: string;
    version: string;
    mode: number;
    icon?: string;
    desc?: string;
    resolution: Resolution;
    options: LooseObject;
    pages: Page[];
}

const defaultConfig = (resolutionType: number = 0): AppConfig => {
    return {
        uuid: "1",
        title: "title",
        version: "0.0.0",
        mode: 0,
        resolution: {
            type: resolutionType,
            //默认按照1920*1080计算分辨率
            //1080 - 107(减去多余高度)
            height: 973,
            //1920-300(减去左侧宽度)
            width: 1620,
        },
        options: {
            grid: {
                size: 10,
                visible: true,
            },
            scroller: {
                enabled: true,
                background: {
                    opacity: 1,
                    color: "#f0f0f0",
                    image: undefined,
                    size: {
                        width: 1620,
                        height: 973,
                    },
                },
            },
            // 大屏多页自动轮播（预览运行时生效）
            carousel: {
                enabled: false,
                intervalMs: 5000,
            },
        },
        pages: [
            {
                title: "default",
                pageData: null,
            },
        ],
    };
};

export { defaultConfig };
