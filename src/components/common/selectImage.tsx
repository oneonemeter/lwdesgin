import { Input, Upload, Button, message } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { readFileAsDataUrl } from "/@/utils/readFile";
import { translate } from "/@/utils/translate";


export interface ImageSelectProps {
  value?: string;
  onChange: (url: string | undefined) => void;
}

/**
 * 纯前端图片选择器：支持上传本地图片为 Data URL，也可直接填写图片地址。
 * 不依赖任何后端上传接口。
 */
export function ImageSelect({ value, onChange }: ImageSelectProps) {
  const preview = value?.trim();
  const urlInputValue =
    preview && !preview.startsWith("data:") ? preview : "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {preview ? (
          <img
            src={preview}
            alt=""
            style={{
              width: 48,
              height: 36,
              objectFit: "contain",
              border: "1px solid #eee",
              borderRadius: 2,
              background: "#fafafa",
              flex: "0 0 auto",
            }}
          />
        ) : (
          <div
            style={{
              width: 48,
              height: 36,
              border: "1px dashed #d9d9d9",
              borderRadius: 2,
              color: "#bbb",
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flex: "0 0 auto",
            }}
          >
            {translate("common.image.none")}
          </div>
        )}
        <Upload
          accept=".jpg,.jpeg,.png,.gif"
          showUploadList={false}
          beforeUpload={(file) => {
            if (file.size > 20 * 1024 * 1024) {
              message.error(translate("common.image.uploadLimit"));
              return Upload.LIST_IGNORE;
            }
            readFileAsDataUrl(file)
              .then((url) => onChange(url))
              .catch((err) => message.error(String(err)));
            return false;
          }}
        >
          <Button size="small" icon={<UploadOutlined />}>
            {translate("common.image.upload")}
          </Button>
        </Upload>
        {preview ? (
          <Button size="small" type="text" onClick={() => onChange(undefined)}>
            {translate("common.clear")}
          </Button>
        ) : null}
      </div>
      <Input
        size="small"
        value={urlInputValue}
        placeholder={translate("common.image.orInputUrl")}
        onChange={(event) => onChange(event.target.value || undefined)}
      />
    </div>
  );
}
