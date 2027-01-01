import type { JSX } from "react";
import { Carousel } from "antd";
import { useEffect, useMemo } from "react";
import { UploadFile } from "antd/lib/upload/interface";
import { Size } from "@antv/x6";
import { translate } from "/@/utils/translate";
interface IProps {
    slideGroup: Array<UploadFile>,
    style: Size
    node?
}
const Slide = (props: IProps) => {
    const { slideGroup, style, node } = props

    const width = `${style.width}px`
    const height = `${style.height}px`
    const inner = "slide" + String(props.node?.id)
    const dom = document.getElementById(inner)
    const slides = useMemo<JSX.Element[]>(
        () =>
            slideGroup.map((item, index) => (
                <img
                    key={item.uid ?? index}
                    src={item.url}
                    style={{
                        maxWidth: "100%",
                        maxHeight: "100%",
                        objectFit: "contain",
                    }}
                />
            )),
        [slideGroup]
    );
    useEffect(() => {
        if (dom) {
            const classN = dom.getElementsByClassName("slick-slider")[0] as HTMLElement
            if (classN) classN.style.height = ""
        }
    }, [dom, style.width, style.height]);
    if (!slideGroup.length) {
        return (
            <div
                id={inner}
                style={{
                    width,
                    height,
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 8,
                    border: "1px dashed var(--lw-border-color, #d9d9d9)",
                    borderRadius: 4,
                    color: "var(--lw-text-muted, #999)",
                    fontSize: 13,
                    textAlign: "center",
                }}
            >
                {translate("form.slideshow.empty")}
            </div>
        );
    }
    return (
        <div id={inner}>
            <Carousel
                style={{
                    width,
                    height,
                    position: 'fixed'
                }}
                 autoplay
            >{slides}</Carousel>
        </div>
    )

}

export { Slide }
