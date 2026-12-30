/**
 * 外部插件示例：实现 IPlugin 接口后放入本目录即可被扫描加载。
 */
export default class HelloNode {
  info = {
    id: "shape-hello-node",
    name: "示例节点",
    type: "外部插件",
    group: "外部插件",
    version: "1.0.0",
    author: "lwdesgin",
    desc: "扫描目录加载的示例矩形",
  };

  constructor() {
    this.realMetaData = {
      shape: "rect",
      width: 120,
      height: 48,
      attrs: {
        body: {
          fill: "#1677ff",
          stroke: "#0958d9",
          rx: 4,
          ry: 4,
        },
        text: {
          fill: "#fff",
          fontSize: 14,
          text: "Hello",
        },
      },
      data: {
        editable: true,
        values: {},
      },
    };
    this.displayMetaData = {
      shape: "rect",
      width: 36,
      height: 36,
      attrs: {
        body: {
          fill: "#1677ff",
          stroke: "#0958d9",
        },
      },
      data: {
        name: this.info.name,
        realMetaData: this.realMetaData,
      },
    };
  }

  register() {}
}
