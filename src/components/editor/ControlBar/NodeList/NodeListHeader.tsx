import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import styles from "./index.module.less"
import {
  SearchOutlined,
  LeftOutlined
} from "@ant-design/icons"
import { Button, Input } from "antd"
import type { InputRef } from "antd"
import { debounce } from "lodash"
import { translate } from "/@/utils/translate";

export const NodeListHeader = (props) => {
  const { searchCallBack } = props
  const [searching, setSearching] = useState(false)
  const [searchText, setSearchText] = useState('')
  const searchInputRef = useRef<InputRef>(null)
  const [inputStyle, setInputStyle] = useState({
    width: '10px'
  })
  const searchCallBackRef = useRef(searchCallBack)
  searchCallBackRef.current = searchCallBack
  const debouncedSearch = useMemo(
    () => debounce((text) => searchCallBackRef.current?.(text), 100),
    []
  )
  const changeText = useCallback((text) => {
    setSearchText(text)
    debouncedSearch(text)
  }, [debouncedSearch])
  
  useEffect(() => {
    if (searchInputRef.current) {
      setInputStyle({
        width: '100%'
      })
    }
    if (!searching) {
      changeText('')
    }
  }, [changeText, searching])
  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch])
  return <div className={styles.nodeListHeader}>
    {
      searching ? <>
        <Button className={styles.backBtn} icon={<LeftOutlined />} onClick={() => {
          setInputStyle({
            width: '10px'
          })
          setTimeout(() => {
            setSearching(false)
          }, 150)
        }} />
        <Input ref={searchInputRef} value={searchText} className={styles.searchInput} size="small" style={inputStyle} onChange={(e) => changeText(e.target.value)}></Input>
      </> : <>
        <span className={styles.searchLabel}>{translate("editor.nodeList.element")}</span>
        <Button className={styles.searchBtn} icon={<SearchOutlined />} onClick={() => setSearching(true)} />
      </>
    }
  </div>
}
