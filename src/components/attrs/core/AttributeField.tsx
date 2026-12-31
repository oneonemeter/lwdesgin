import React, { type ReactNode } from "react";
import { Input, InputNumber, Radio, Select, Switch } from "antd";
import { DebouncedColor } from "../../common/inputColor";
import styles from "./AttributeField.module.less";
import {
  AttributeType,
  type AttributeField as AttributeFieldDefinition,
} from "./types";
import { translate } from "/@/utils/translate";


export interface AttributeFieldProps {
  field: AttributeFieldDefinition;
  value?: unknown;
  onChange?: (value: unknown) => void;
  /** 在控件右侧追加业务插槽，例如变量绑定按钮 */
  extra?: ReactNode;
  /** 基础控件当前值变化后，是否触发额外回调（如提交到 X6 节点） */
  onBlur?: () => void;
  /** 是否强制隐藏（由上层布局控制） */
  hidden?: boolean;
}

const toOptionList = (field: AttributeFieldDefinition) => {
  if (field.options?.length) {
    return field.options.map((option) => ({
      label: option.label,
      value: option.value,
      disabled: option.disabled,
    }));
  }
  return [];
};

/**
 * 渲染单个基础属性字段。
 *
 * 该组件是受控组件：不保存任何业务状态，只根据 value 渲染，并把输入值通过
 * onChange 回传。X6、ECharts 或普通表单接入时，由各自的适配器决定如何持久化。
 */
export const AttributeField = ({
  field,
  value,
  onChange,
  extra,
  onBlur,
  hidden,
}: AttributeFieldProps) => {
  if (hidden) return null;

  const disabled = field.disabled || field.readOnly;
  const stringValue = value == null ? "" : String(value);

  let control: ReactNode;

  switch (field.type) {
    case AttributeType.TextInput:
      control = (
        <Input
          className={styles.input}
          value={stringValue}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          disabled={disabled}
          readOnly={field.readOnly}
          onChange={(event) => onChange?.(event.target.value)}
          onBlur={onBlur}
        />
      );
      break;

    case AttributeType.TextArea:
      control = (
        <Input.TextArea
          className={styles.input}
          value={stringValue}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          disabled={disabled}
          readOnly={field.readOnly}
          autoSize={{ minRows: 2, maxRows: 6 }}
          onChange={(event) => onChange?.(event.target.value)}
          onBlur={onBlur}
        />
      );
      break;

    case AttributeType.NumberInput:
      control = (
        <InputNumber
          className={styles.input}
          value={(value as number | string | undefined) ?? undefined}
          min={field.min}
          max={field.max}
          step={field.step}
          precision={field.precision}
          placeholder={field.placeholder}
          disabled={disabled}
          readOnly={field.readOnly}
          onChange={(nextValue) => onChange?.(nextValue)}
          onBlur={onBlur}
        />
      );
      break;

    case AttributeType.Switch:
      control = (
        <Switch
          checked={Boolean(value)}
          disabled={disabled}
          onChange={(checked) => onChange?.(checked)}
        />
      );
      break;

    case AttributeType.ColorInput:
      control = (
        <DebouncedColor
          value={stringValue}
          disabled={disabled}
          onChange={(nextValue) => onChange?.(nextValue)}
          style={{ width: "100px" }}
        />
      );
      break;

    case AttributeType.Select:
      control = (
        <Select
          className={styles.input}
          value={value as string | number | boolean | undefined}
          options={toOptionList(field)}
          disabled={disabled}
          onChange={(nextValue) => onChange?.(nextValue)}
        />
      );
      break;

    case AttributeType.Radio:
      control = (
        <Radio.Group
          value={value}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.value)}
        >
          {toOptionList(field).map((option) => (
            <Radio key={String(option.value)} value={option.value}>
              {option.label}
            </Radio>
          ))}
        </Radio.Group>
      );
      break;

    default:
      control = (
        <span className={styles.unsupported}>
          {translate("attr.unknownType")}{field.type}
        </span>
      );
  }

  return (
    <div className={styles.field}>
      <div className={styles.label} title={field.description}>
        {field.label}
      </div>
      <div className={styles.control}>
        {control}
        {extra}
      </div>
    </div>
  );
};

export default AttributeField;
