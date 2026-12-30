import { useMemo } from "react";
import { AttributeField } from "./AttributeField";
import styles from "./AttributePanel.module.less";
import type {
  AttributeField as AttributeFieldDefinition,
  AttributePanelProps,
  AttributeValues,
} from "./types";
import { translate } from "/@/utils/translate";


/**
 * 根据字段声明渲染属性面板。
 *
 * 设计原则：
 * 1. 面板只持有纯 values，不依赖 X6 / ECharts。外部可以自由接入 Form、localStorage、
 *    Zustand、X6 node.data 等数据源。
 * 2. 基础字段（文本、数字、开关、颜色、下拉、单选）直接使用内置控件。
 * 3. 图例、表格等复杂字段通过 renderers 注入，避免把业务编辑器耦合到基础组件。
 * 4. 字段顺序和分组由 fields 定义决定；可见性由 visibleWhen(values) 决定。
 *
 * 示例：
 * ```tsx
 * const fields: AttributeField[] = [
 *   { key: "title", label: "标题", type: "textInput", defaultValue: "图表" },
 *   { key: "show", label: "显示", type: "switch", defaultValue: true },
 * ];
 *
 * <AttributePanel
 *   fields={fields}
 *   values={{ title: "图表", show: true }}
 *   onChange={(key, value, next) => setValues(next)}
 * />
 * ```
 */
export const AttributePanel = ({
  fields,
  values,
  onChange,
  renderers,
  className,
  emptyText = translate("attr.noConfigurable"),
}: AttributePanelProps) => {
  const visibleFields = useMemo(
    () => fields.filter((field) => field.visibleWhen?.(values) !== false),
    [fields, values]
  );

  // 按定义中第一次出现的组顺序分组，组内按 order 稳定排序。
  const groups = useMemo(() => {
    const groupOrder: string[] = [];
    const groupMap = new Map<string, AttributeFieldDefinition[]>();

    visibleFields.forEach((field) => {
      const groupName = field.group || "";
      if (!groupMap.has(groupName)) {
        groupOrder.push(groupName);
        groupMap.set(groupName, []);
      }
      groupMap.get(groupName)!.push(field);
    });

    return groupOrder.map((groupName) => {
      const groupFields = groupMap.get(groupName)!.slice();
      groupFields.sort((left, right) => {
        const leftOrder = left.order ?? Number.MAX_SAFE_INTEGER;
        const rightOrder = right.order ?? Number.MAX_SAFE_INTEGER;
        return leftOrder - rightOrder;
      });
      return { groupName, groupFields };
    });
  }, [visibleFields]);

  const handleFieldChange = (field: AttributeFieldDefinition, value: unknown) => {
    const nextValues: AttributeValues = { ...values, [field.key]: value };
    onChange(field.key, value, nextValues);
  };

  if (!visibleFields.length) {
    return <div className={styles.empty}>{emptyText}</div>;
  }

  return (
    <div className={className ? `${styles.panel} ${className}` : styles.panel}>
      {groups.map(({ groupName, groupFields }) => (
        <div className={styles.group} key={groupName || "__default__"}>
          {groupName ? (
            <div className={styles.groupTitle}>{groupName}</div>
          ) : null}
          {groupFields.map((field) => {
            // field.renderer 优先级最高，其次按属性类型查找；这样复杂字段可以注入，
            // 基础字段也可以在外部被替换而不影响 core 本身。
            const customRenderer =
              (field.renderer && renderers?.[field.renderer]) ||
              renderers?.[field.type];

            if (customRenderer) {
              const CustomRenderer = customRenderer;
              return (
                <CustomRenderer
                  key={field.key}
                  field={field}
                  value={values[field.key]}
                  values={values}
                  onChange={(value) => handleFieldChange(field, value)}
                />
              );
            }

            return (
              <AttributeField
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={(value) => handleFieldChange(field, value)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default AttributePanel;
