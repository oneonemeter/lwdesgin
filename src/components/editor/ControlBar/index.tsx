import { Button, Tooltip } from "antd"
import EditorGraph from "../graph"
import styles from "./index.module.less"
import {
  DeploymentUnitOutlined
} from "@ant-design/icons"
import { useEffect, useRef, useState } from "react"
import { NodeList } from "./NodeList"
import { translate } from "/@/utils/translate";
import { useLocale } from "/@/locale/useLocale";


const controlBtns = [
  {
    key: 0,
    labelKey: "editor.nodeList.title",
    icon: <DeploymentUnitOutlined />
  }
]
const keyComponentMap = {
  0: <NodeList />
}
export const ControlBar = () => {
  useLocale();
  const [checkBtnKey, setCheckBtnKey] = useState<number | null>(null)
  const handleCheck = (key) => {
    if (checkBtnKey === key) {
      setCheckBtnKey(null)
    } else {
      setCheckBtnKey(key)
    }
  }
  return <div className={styles.controlBar}>
    <div className={styles.btns}>
      {
        controlBtns.map(btn => {
          return <Tooltip key={btn.key} title={translate(btn.labelKey)}>
            <Button  type={checkBtnKey === btn.key ? "primary" : 'default'} icon={btn.icon} onClick={() => handleCheck(btn.key)} />
          </Tooltip>
        })
      }
    </div>

    {checkBtnKey != null && <div className={styles.content}>
      {keyComponentMap[checkBtnKey]}
    </div>}
  </div>
}
