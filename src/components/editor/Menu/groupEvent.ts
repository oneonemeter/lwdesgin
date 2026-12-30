import { Cell, Graph } from "@antv/x6";
import { getChildrenData } from "./groupComponent";
import { CLOUDCOMPONENT_GROUPCHILD } from "../../../common/constants";
import { getCellName } from "/@/plugins";
import EditorGraph from "../graph";
import { History } from "@antv/x6";

export const groupNodeAdded = (graph: Graph) => {
  graph.on("node:added", ({ node, options }) => {
    const data: LooseObject = node.getData();
    if (data) {
      const { x, y } = node.position();
      const { width, height } = node.size();
      //&&&&&&
      if (x < 0 && y < 0) {
        // 左上
        node.setPosition(0, 0);
      } else if (
        x + width > EditorGraph.appConfig.resolution.width &&
        y + height > EditorGraph.appConfig.resolution.height
      ) {
        // 右下
        node.setPosition(
          EditorGraph.appConfig.resolution.width - width,
          EditorGraph.appConfig.resolution.height - height
        );
      } else if (x + width > EditorGraph.appConfig.resolution.width && y < 0) {
        // 右上
        node.setPosition(EditorGraph.appConfig.resolution.width - width, 0);
      } else if (
        x < 0 &&
        y + height > EditorGraph.appConfig.resolution.height
      ) {
        // 左下
        node.setPosition(0, EditorGraph.appConfig.resolution.height - height);
      } else if (y >= 0 && x < 0) {
        // 左
        node.setPosition(0, y);
      } else if (x >= 0 && y < 0) {
        // 上
        node.setPosition(x, 0);
      } else if (
        x + width > EditorGraph.appConfig.resolution.width &&
        y + height <= EditorGraph.appConfig.resolution.height
      ) {
        // 右
        node.setPosition(EditorGraph.appConfig.resolution.width - width, y);
      } else if (
        y + height > EditorGraph.appConfig.resolution.height &&
        x + width <= EditorGraph.appConfig.resolution.width
      ) {
        // 下
        node.setPosition(x, EditorGraph.appConfig.resolution.height - height);
      }
      //&&&&&
      const parentNode = node.getParent();
      // cells?.forEach((cell)=>{
      //     if(cell?.data){
      //         cell.data.cellName+=Math.random().toString(36).slice(2);
      //     }
      // })
      node.data.cellName = getCellName(EditorGraph.graph, node.data.cellName);
      if (parentNode) {
        parentNode.addChild(node);
        node.setParent(parentNode);
      }
      if (data?.[CLOUDCOMPONENT_GROUPCHILD] === true) {
        return setTimeout(function () {
          node.remove();
        }, 0);
      }
      if (data?.children) {
        const { x, y } = node.position();
        graph.use(
          new History({
              enabled: false,
          }),
        );
        const childs: Cell[] = [];
        data.children.forEach((nodeObj) => {
          if (typeof nodeObj === "object") {
            const { nodeJSON, ref } = nodeObj;
            const childNode = graph.createNode(JSON.parse(nodeJSON));
            graph.addNode(childNode);
            childNode.setParent(node);
            childNode.setPosition(x + ref.x, y + ref.y);
            childs.push(childNode);
          }
        });
        node.toFront();
        node.setChildren(childs);
        graph.use(
          new History({
              enabled: true,
          }),
        );
      }
    }
  });
};
export const groupNodeChangeSize = (graph: Graph) => {
  graph.on("node:change:size", ({ cell, current, options, previous }) => {
    if (
      current?.width === undefined ||
      previous?.width === undefined ||
      current?.height === undefined ||
      previous?.height === undefined ||
      !cell.isNode()
    )
      return;
    const { direction } = options;
    const { x: parentX, y: parentY } = cell.position();

    const changedWidth = current.width - previous.width;
    const changedHeight = current.height - previous.height;
    cell.getChildren()?.forEach((child) => {
      if (!child.isNode()) return;
      const childSize = child.size();

      const childChangedWidth = Math.abs(
        childSize.width + (childSize.width / previous.width) * changedWidth
      );
      const childChangedHeight = Math.abs(
        childSize.height + (childSize.height / previous.height) * changedHeight
      );

      const change = {
        width: childChangedWidth,
        height: childChangedHeight,
      };

      const { x: childX, y: childY } = child.position();
      const absX =
        (Math.abs(childX - parentX) / previous.width) * changedWidth;
      const absY =
        (Math.abs(childY - parentY) / previous.height) * changedHeight;

      let x = childX + absX;
      let y = childY + absY;

      switch (direction) {
        case "top-right":
          y -= (childSize.height / previous.height) * changedHeight;
          break;
        case "top-left":
          x -= (childSize.width / previous.width) * changedWidth;
          y -= (childSize.height / previous.height) * changedHeight;

          break;
        case "bottom-right":
          break;
        case "bottom-left":
          x -= (childSize.width / previous.width) * changedWidth;
          break;
        default:
          break;
      }

      child.position(x, y);
      child.size(change, {
        direction: options.direction,
      });
    });
    if (cell.getChildren()) {
      const nodesData = getChildrenData(cell);
      cell.setData({ children: nodesData });
    }
  });
};

const getR = ({ width, height }) => {
  return Math.pow(Math.pow(width / 2, 2) + Math.pow(height / 2, 2), 0.5);
};
const getRadian = (angle) => {
  return (angle * Math.PI) / 180;
};
export const groupNodeChangeRotate = (graph: Graph) => {
  graph.on("node:change:angle", function ({ node, previous, current }) {
    const childs = node.getChildren();

    if (!childs) return;

    const angle = node.getAngle();
    const parentPosition = node.position();
    const parentSize = node.size();
    const center = {
      x: parentPosition.x + parentSize.width / 2,
      y: parentPosition.y + parentSize.height / 2,
    };
    const r = getR(parentSize);
    function getTanDeg(tan) {
      return Math.round(Math.atan(tan) / (Math.PI / 180));
    }
    const result = getTanDeg(parentSize.height / parentSize.width);
    const radian = getRadian((current || 0) + result);

    const currentPosition = {
      x: center.x - r * Math.cos(radian),
      y: center.y - r * Math.sin(radian),
    };

    childs.forEach((child, index) => {
      if (child.isNode()) {
        const nodeAngle = child.getAngle();
        const needRotate = angle - nodeAngle;
        child.rotate(needRotate);
        const { x: childx, y: childy } = child.position();
        let x, y;
        if (childx < center.x && childy < center.y) {
          //左上
          x = currentPosition.x;
          y = currentPosition.y;
        } else if (childx > center.x && childy < center.y) {
          //右上
        } else if (childx < center.x && childy > center.y) {
          //左下
        } else {
          // 其他位置保持默认
        }
        // const childR = getR({
        //     width: center.x - childx,
        //     height: center.y - childy,
        // });
        // console.log("childR", childR, r);
        // const result = getTanDeg(
        //     Math.abs(center.x - childx) / Math.abs(center.y - childy)
        // );
        // const radian = getRadian((current || 0) + result);

        // const currentPosition = {
        //     x: center.x - childR * Math.cos(radian),
        //     y: center.y - childR * Math.sin(radian),
        // };
        // child.setPosition(currentPosition.x, currentPosition.y);
      }
    });
  });
};
