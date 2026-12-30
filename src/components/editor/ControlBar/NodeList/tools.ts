import { Node } from "@antv/x6"

export const selectedTool = (node: Node) => {
  !node.hasTool('boundary') && node.addTools({
    name: 'boundary',
    args: {
      attrs: {
        fill: '#32adff',
        stroke: '#007acc',
        strokeWidth: 1,
        fillOpacity: 0.2,
      },
    },
  })
}
export const removeSelectedTool = (node: Node) => {
  node.hasTool('boundary') && node.removeTool('boundary')
}
