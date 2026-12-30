import type { UploadFile } from "antd/lib/upload/interface";
import type { AttributeRendererProps } from "../core/types";
import { EditorRow } from "./EditorRow";
import { ImageListUpload } from "../../common/uploadImageList";
import type { antdListType } from "../../common/uploadImageList";

/** 轮播图/图片列表字段编辑器 */
export function ImageListAttrEditor({
  field,
  value,
  onChange,
}: AttributeRendererProps) {
  const images = Array.isArray(value) ? (value as UploadFile[]) : [];
  const listType = field.props?.listType as antdListType | undefined;
  const fileNamePrefix = field.props?.fileNamePrefix as string | undefined;
  const maxCount = field.props?.maxCount as number | undefined;

  return (
    <EditorRow label={field.label}>
      <ImageListUpload
        value={images}
        listType={listType}
        fileNamePrefix={fileNamePrefix}
        maxCount={maxCount}
        onChange={(nextImages) => onChange(nextImages)}
      />
    </EditorRow>
  );
}

export default ImageListAttrEditor;
