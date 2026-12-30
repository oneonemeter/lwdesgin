import { Cell } from "@antv/x6";
import { CLOUDCOMPONENT_GROUPCHILD } from "../common/constants";
import { v4 as uuidv4 } from "uuid";
/**
 * 深拷贝
 * @param p
 * @param c
 * @returns
 */
const deepCopy = (p, c?) => {
    const copy = c || {};
    for (const i in p) {
        if (typeof p[i] === "object") {
            copy[i] = Array.isArray(p[i]) ? [] : {};
            deepCopy(p[i], copy[i]);
        } else {
            copy[i] = p[i];
        }
    }
    return copy;
};

/**
 * 寻找指定 classname 的子节点
 * @param childElement
 * @param className
 * @returns
 */
const findClassName = (childElement, className: string): HTMLElement | null => {
    if (!childElement) return null;
    let res;
    for (let i = 0; i < childElement.length; i++) {
        if (childElement.item(i).className == className) {
            res = childElement.item(i);
            return res;
        } else {
            res = findClassName(childElement.item(i).children, className);
        }
    }
    return res;
};
const findClassNameChilds = (
    childElement,
    className: string
): HTMLElement[] => {
    if (!childElement) return [];
    let res: HTMLElement[] = [];
    for (let i = 0; i < childElement.length; i++) {
        if (childElement.item(i).className == className) {
            res.push(childElement.item(i));
        } else if (childElement.item(i).children) {
            res = res.concat(
                findClassNameChilds(childElement.item(i).children, className)
            );
        }
    }
    return res;
};

/**
 * 删除对象的某个属性
 * @param obj 要删除属性的对象
 * @param deleteKey 要删除的属性数组
 * @returns
 */
const omit = (obj: object, deleteKey: Array<string>) => {
    const res = JSON.parse(
        JSON.stringify(obj, function (key, value) {
            if (deleteKey.includes(key)) {
                return undefined;
            } else {
                return value;
            }
        })
    );
    return res;
};

/**
 * 返回数组的下一项
 * @param array length 大于1的数组
 * @param current 当前项的值 or array[index][keyName]
 * @param keyName array某一项的keyname
 * @returns 下一项的值
 */
const returnArrNextVal = (array: unknown[], current, keyName?) => {
    if (array.length == 0) return;
    if (array.length == 1) return keyName ? array[0][keyName] : array[0];
    let index;
    if (keyName) {
        index = array.findIndex((itm) => {
            return itm[keyName] === current;
        });
    } else {
        index = array.findIndex((itm) => {
            return itm === current;
        });
    }
    if (index == -1 || index == array.length - 1) index = 0;
    else index++;

    return keyName ? array[index][keyName] : array[index];
};

const queryURLParameter = (url: string) => {
    const regx = /([^&?=]+)=([^&?=]+)/g;
    const obj = {};
    url.replace(regx, (...args) => {
        if (obj[args[1]]) {
            obj[args[1]] = Array.isArray(obj[args[1]])
                ? obj[args[1]]
                : [obj[args[1]]];
            obj[args[1]].push(args[2]);
        } else {
            obj[args[1]] = args[2];
        }
        return "";
    });

    return obj;
};

function getBytes(str) {
    let bytes = str.length;
    for (let i = bytes; i--; ) {
        if (str.charCodeAt(i) > 255) {
            bytes++;
        }
    }
    return bytes;
}
const wrapGroupComponentChild = (
    cells: Cell[] | Cell,
    value: boolean = true
) => {
    if (Array.isArray(cells)) {
        cells.forEach((cell) => {
            const childs = cell.getChildren();
            childs?.forEach((child) => {
                child.setData({
                    [CLOUDCOMPONENT_GROUPCHILD]: value,
                });
            });
        });
    } else {
        cells.setData({
            [CLOUDCOMPONENT_GROUPCHILD]: value,
        });
    }
};

const getUuidClassName = (req): string | null => {
    if (!req?.type) return null;
    if (req.type === "image") {
        return `Img${uuidv4().split("-").join("")}`;
    }
    if (req.type === "group") {
        return `Group${uuidv4().split("-").join("")}`;
    }
    return null;
};

const getRoleLevel = (curRole, roles, powerName) => {
    const userRole = roles.find((role) => role.id == curRole);
    if (!userRole) return;
    const level = userRole.powerName.find(
        (power) => power.name == powerName
    );
    return level;
};

const getLevel = (role,powerName) =>{
    const level = role.powerName.find(
        (power) => power.name == powerName
    );
    return level;
}

function copyToClipboard(textToCopy) {
    // navigator clipboard api needs a secure context (https)
    if (navigator.clipboard && window.isSecureContext) {
        // navigator clipboard api method'
        return navigator.clipboard.writeText(textToCopy);
    } else {
        // text area method
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy;
        // make the textarea out of viewport
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        return new Promise((res, rej) => {
            // here the magic happens
            document.execCommand('copy') ? res('') : rej();
            textArea.remove();
        });
    }
}
export {
    returnArrNextVal,
    omit,
    findClassName,
    deepCopy,
    queryURLParameter,
    getBytes,
    findClassNameChilds,
    wrapGroupComponentChild,
    getUuidClassName,
    getRoleLevel,
    copyToClipboard,
    getLevel
};
