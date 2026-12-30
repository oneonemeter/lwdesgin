import type { JSX } from "react";
import { Carousel } from "antd";
import { useEffect, useState } from "react";
import { UploadFile } from "antd/lib/upload/interface";
import { Size } from "@antv/x6";
interface IProps {
    slideGroup: Array<UploadFile>,
    style: Size
    node?
}
const Slide = (props: IProps) => {
    const { slideGroup, style, node } = props

    const width = `${style.width}px`
    const height = `${style.height}px`
    const [data, setData] = useState<JSX.Element[]>([])
    const inner = "slide" + String(props.node.id)
    const dom = document.getElementById(inner) as HTMLElement
    useEffect(() => {
        const arr = slideGroup.map((item, index) => {
            return <img key={index} src={item.url} style={{
                maxWidth: '100%',
                maxHeight: '100%',
                // objectFit: 'scale-down'
                objectFit: "contain"
            }} />
        })
        setData(arr)
    }, [slideGroup])
    useEffect(()=>{
        if (dom) {
            const classN = dom.getElementsByClassName("slick-slider")[0] as HTMLElement
            if (classN) classN.style.height = ""
        }
    },[dom,style.width,style.height]);
    return (
        <div id={inner}>
            <Carousel
                style={{
                    width,
                    height,
                    position: 'fixed'
                }}
                 autoplay
            >{data}</Carousel>
        </div>
    )

}

export { Slide }