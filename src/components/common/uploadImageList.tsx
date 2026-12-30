import { Upload, message, Input, Button } from "antd";
import { UploadFile } from "antd/lib/upload/interface";
import { useState, memo, useEffect } from "react";
import intl from "react-intl-universal";
import { PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { readFileAsDataUrl } from "/@/utils/readFile";
import { translate } from "/@/utils/translate";
export type antdListType = "text" | "picture" | "picture-card";
interface ImageSelectProps {
    value: Array<UploadFile>;
    listType?: antdListType;
    fileNamePrefix?: string;
    maxCount?: number;
    onChange: (imagesList: Array<UploadFile>) => void;
}

const ImageListUpload = memo((props: ImageSelectProps) => {
    const [images, setImages] = useState<Array<UploadFile>>(props.value);
    const listType = props.listType;
    const fileNamePrefix = props.fileNamePrefix || translate("common.imagePrefix");
    const maxCount = props.maxCount || 10;
    useEffect(() => {
        setImages((previous) =>
            previous === props.value ? previous : props.value
        );
    }, [props.value]);
    const UploadButton =
        listType === "picture-card" ? (
            <div>
                <PlusOutlined />
                <div style={{ marginTop: 8 }}>
                    {intl.get("common.image.upload")}
                </div>
            </div>
        ) : (
            <Button icon={<UploadOutlined />}>
                {intl.get("common.image.upload")}
            </Button>
        );

    const updateImages = (
        status: string,
        url: string | undefined = undefined
    ) => {
        if (status === "uploading") {
            const copyImages = JSON.parse(JSON.stringify(images));
            copyImages.push({
                uid: copyImages.length,
                status,
            });
            setImages(copyImages);
        }
        if (status === "done" && url != null && url.trim().length > 0) {
            const copyImages = JSON.parse(JSON.stringify(images));
            copyImages[copyImages.length] = {
                uid: copyImages.length,
                name: `${fileNamePrefix}${copyImages.length + 1}`,
                status,
                url,
            };
            setImages(copyImages);
            props.onChange(copyImages);
        }
    };

    const upload = (options) => {
        if (images.length >= maxCount)
            return message.error(
                translate("common.image.countLimit", { maxCount })
            );
        updateImages("uploading");
        const { onProgress, file } = options;
        readFileAsDataUrl(file)
            .then((url) => {
                updateImages("done", url);
                onProgress?.({ percent: 100 });
            })
            .catch((err) => {
                message.error(String(err));
            });
    };
    const handleChange = (info) => {
        const res = images.filter((item) => item.uid !== info.file.uid);
        setImages(res);
        props.onChange(res);
    };
    return (
        <div style={{ width: "100%" }}>
            <Upload
                accept=".jpg,.jpeg,.png,.gif"
                listType={listType}
                fileList={images}
                customRequest={(options)=>{
                    if(typeof options.file != "string"){
                        if(options.file.type == ""){
                            return message.warning(translate("common.image.formatError"));
                        }
                    }
                    upload(options)
                }}
                onChange={handleChange}
                maxCount={props.maxCount || 10}
            >
                {images.length < maxCount && UploadButton}
            </Upload>
        </div>
    );
});
export { ImageListUpload };
