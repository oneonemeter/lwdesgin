
import { translate } from "/@/utils/translate";
/** 把本地文件读取为 Data URL，供纯前端图片上传/预览使用，不经过后端。 */
export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error(translate("file.readFailed")));
    reader.readAsDataURL(file);
  });
}
