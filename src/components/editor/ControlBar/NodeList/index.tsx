import { Empty } from "antd"
import styles from "./index.module.less"
import { NodeListHeader } from "./NodeListHeader";
import { NodeListItem } from "./NodeListItem";
import EditorGraph from "../../graph";
import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { Node } from "@antv/x6";
import { translate } from "/@/utils/translate";


const reducer = (state: ActiveNodes, action: ActiveNodesAction) => {
  switch (action.type) {
    case 'add':
      state.nodes.push(action.node.id)
      return { nodes: state.nodes };
    case 'delete': {
      const index = state.nodes.findIndex(id => { return id === action.node.id })
      state.nodes.splice(index, 1)
      return { nodes: state.nodes };
    }
    default:
      throw new Error();
  }
}
export const NodeList = () => {
  const [nodes, setNodes] = useState<Node[]>(EditorGraph.graph.getNodes());
  const [activeNodes, disPatch] = useReducer(reducer, { nodes: [] });
  const [selectCount,setSelectCount] = useState(EditorGraph.graph.getSelectedCells());
  useEffect(() => {
    const addHanlder = ({ node }) => {
      setNodes([...EditorGraph.graph.getNodes()])
    }
    const removeHandler = ({ node }) => {
      setNodes([...EditorGraph.graph.getNodes()])
    }
    const selectNum = ()=>{
      setSelectCount(EditorGraph.graph.getSelectedCells())
    }
    EditorGraph.graph.on('node:added', addHanlder)
    EditorGraph.graph.on('node:removed', removeHandler)
    EditorGraph.graph.on('node:selected', selectNum)
    EditorGraph.graph.on('node:click', selectNum)
    EditorGraph.graph.on('blank:click', selectNum)
   // EditorGraph.graph.on('node:changed:data', addHanlder);
    return () => {
      EditorGraph.graph.off('node:added', addHanlder)
      EditorGraph.graph.off('node:removed', removeHandler)
      EditorGraph.graph.off('node:selected', selectNum)
      EditorGraph.graph.off('node:click', selectNum)
      EditorGraph.graph.off('blank:click', selectNum)
    //  EditorGraph.graph.off('node:changed:data', addHanlder);
    }
  }, [])

  const itemsEl = useMemo(() => {
    const selectedIds = new Set(selectCount.map((cell) => cell.id));
    return nodes.map(n => {
      if (n.getParent()) {
        return null
      }
      return <NodeListItem 
        key={n.id}
        node={n}
        active={selectedIds.has(n.id)}
        handleClick={(node) => {
          if (activeNodes.nodes.includes(node.id)) {
            disPatch({ type: 'delete', node })
          } else {
            disPatch({ type: 'add', node })
          }
        }} />
    })
  }, [nodes, activeNodes,selectCount])

  const handleSearch = useCallback((text) => {
    const allNodes = EditorGraph.graph.getNodes()
    if (text === '') {
      setNodes(allNodes)
    } else {
      setNodes(allNodes.filter(node => {
        return node.data.cellName.includes(text)
      }))
    }
  }, [])
  return (
    <div className={styles.nodeList} >
      <NodeListHeader searchCallBack={handleSearch} nodes={nodes}/>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {
          itemsEl.length > 0 ? itemsEl : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={translate("editor.nodeList.empty")}/>
        }
      </ul>
    </div>
  )
}

interface ActiveNodes {
  nodes: string[]
}

interface ActiveNodesAction {
  type: "add" | "delete"
  node: Node
}
