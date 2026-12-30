import intl from 'react-intl-universal';
import locale from '/@/locale';

/**
 * 读取国际化文案。
 *
 * 注意：schema 文件可能在任何组件渲染前就被导入（例如属性字段定义在模块顶层执行）。
 * 因此这里确保 locale 单例已经初始化，避免模块级 translate(...) 得到空字符串。
 */
const translate = (key: string, variables?: Record<string, unknown>) => {
    locale.intl();
    return intl.get(key, variables);
};

export { translate };
