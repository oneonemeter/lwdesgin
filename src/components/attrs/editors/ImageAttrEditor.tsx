import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { ImageSelect } from "../../common/selectImage";

/** 图片地址字段编辑器 */
export function ImageAttrEditor({
  field,
  value,
  onChange,
}: AttributeRendererProps) {
  return (
    <EditorRow label={field.label}>
      <ImageSelect
        value={typeof value === "string" ? value : ""}
        onChange={(url) => onChange(url ?? "")}
      />
    </EditorRow>
  );
}

export default ImageAttrEditor;
