/** 节点/边动效中仍使用的值绑定配置类型（与属性面板 schema 无关）。 */
export type DataType =
  | "boolean"
  | "number"
  | "string"
  | "function"
  | "object"
  | "bigint"
  | "symbol"
  | "undefined";

export type TBehavior = "switch" | "label";

export interface commonConfig {
  noCR?: boolean;
  scopeCR?: boolean;
  behavior: TBehavior;
  condition: number[][] | boolean[] | number[][][];
  label?: string[];
  boolValue?: boolean[];
  switchLabel?: string[];
}

/** 动效/音效值对象的宽松结构，只有 value/config/dataType/showWay 参与判断。 */
export interface BindableValue {
  value?: LooseValue | LooseObject;
  config?: commonConfig;
  dataType?: DataType;
  showWay?: boolean;
  [key: string]: unknown;
}
