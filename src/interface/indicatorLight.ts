import { CellView, Node } from "@antv/x6";

export interface IndicatorLightPatternValue {
    value?: unknown;
    dataType?: string;
    currentPattern?: string;
    patternArr?: string[];
    labelData?: string[];
    colorData?: string[];
    correspondingWords?: string[];
    shapes?: { current?: string; shapeArr?: string[] };
    imgData?: string[];
    options?: unknown[];
    bindingTypes?: string[];
}

export interface valuesInterface {
    pattern: IndicatorLightPatternValue;
}
export interface configInterface {
    values: valuesInterface;
    cellView: CellView | null;
    node: Node;
}
export interface IProps {
    config: configInterface;
}
