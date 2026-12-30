import type { BindableValue, TBehavior } from "../interface/bindConfig";
import { translate } from "/@/utils/translate";


export const getConfigValue = (attr): null | undefined | string | boolean => {
    if (attr == null || typeof attr.config === "undefined") return;

    let res, processName;
    const value = attr.value;
    const behavior = attr.config?.behavior as TBehavior | undefined;
    const config = attr.config
    if (behavior === "label") {
        processName = "label";
    } else {
        processName = "boolValue";
    }
    if ((attr as BindableValue).dataType === "number") {
        if (attr.config.condition?.length == 0) {
            res = null;
        } else {
            if (config.scopeCR) {
                // 处理 scopeCR == true 的情况，对三维数组进行区间判断，满足其中一个区间即可 [[[0,0],[0,0]],[[0,0]]]
                let matchScopeIndex = -1
                for (let i = 0; i < config.condition.length; i++) {
                    for (let j = 0; j < config.condition[i].length; j++) {
                        if (value >= config.condition[i][j][0] && value <= config.condition[i][j][1]) {
                            if (matchScopeIndex == -1) {
                                matchScopeIndex = i
                                break
                            }
                        }
                    }
                }
                if (matchScopeIndex == -1) {
                    res = null
                } else {
                    res = attr.config[processName][matchScopeIndex];
                }
            } else {
                const matchIndex = attr.config?.condition.findIndex(scope => {
                    return value >= scope[0] && value <= scope[1]
                })
                res = attr.config[processName][matchIndex];
            }
        }
    } else if ((attr as BindableValue).dataType === "boolean") {
        if (attr.config.condition?.length == 0) {
            res = null;
        } else {
            const idx = attr.config.condition.findIndex((arr) => value == arr);
            res = attr.config[processName][idx];
        }
    }
    if(attr?.showWay == true){
        res = String(attr.value);
    }
    return res;
};
export const setConfigLabelValue = (node, attr, val) => {
    if (typeof attr.config === "undefined") return;

    let res, processName;
    const value = attr.value;
    const behavior = attr.config?.behavior as TBehavior | undefined;
    if (behavior === "label") {
        processName = "label";
    } else {
        processName = "boolValue";
    }
    if ((attr as BindableValue).dataType === "number") {
        if (attr.config.condition?.length == 0) {
            res = translate("bindOption.noMatch");
        } else {
            attr.config.condition.forEach((scope, index) => {
                if (value >= scope[0] && value <= scope[1]) {
                    res = attr.config[processName][index];
                    const process = attr.config[processName];
                    process[index] = val;
                    node.setData({
                        values: {
                            [attr]: {
                                config: {
                                    [processName]: process,
                                },
                            },
                        },
                    });
                }
            });
        }
    } else {
        if (attr.config.condition?.length == 0) {
            res = translate("bindOption.noMatch");
        } else {
            const idx = attr.config.condition.findIndex((arr) => value == arr);
            res = attr.config[processName][idx];
            const process = attr.config[processName];
            process[idx] = val;
            node.setData({
                values: {
                    [attr]: {
                        config: {
                            [processName]: process,
                        },
                    },
                },
            });
        }
    }
    return res;
};
