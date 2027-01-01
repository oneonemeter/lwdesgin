export const defaulOptions: LooseObject = {
    //限制节点拖出画布
    // translating: {
    //     restrict: true,
    //   },
    registerNode: true,
    //对齐线
    snapline: {
        enabled: true,
        clean: true,
    },
    clipboard: {
        enabled: true,
        useLocalStorage: true,
    },
    history: {
        enabled: true,
        beforeAddCommand(event, args) {
            if (args?.key) {
                if (args.key == "tools") {
                    return false;
                }
            }
            return true;
        },
    },
    keyboard: {
        enabled: true,
        global: false,
    },
    // panning: {//画布是否支持平移
    //      enabled: true,
    //      modifiers: 'shift',
    //   },
    scroller: {
        enabled: true,
        autoResize: false,
        pageHeight: 1920,
        pageWidth: 1080,
        pageVisible: true,
        minVisibleWidth: 300,
        minVisibleHeight: 300,
        background: {
            opacity: 1,
            color: "#f0f0f0",
        },
    },
    mousewheel: {
        enabled: true,
        modifiers: "ctrl",
    },
    interacting:(cellView)=> {
        if (
            cellView.cell?.data?.moveable != null &&
            cellView.cell.data.moveable == false
        ) {
            return  false ;
        }
        return true;
    },
    highlighting: {
        magnetAvailable: {
            name: "stroke",
            args: {
                padding: 2,
                attrs: {
                    strokeWidth: 1,
                },
            },
        },
        // 拖线接近目标节点/端口时的吸附高亮
        magnetAdsorbed: {
            name: "stroke",
            args: {
                padding: 4,
                attrs: {
                    stroke: "#5F95FF",
                    strokeWidth: 2,
                },
            },
        },
    },
    connecting: {
        // 拖线接近节点（bbox 外扩一定距离或进入节点内部）即吸附到最近端口
        snap: {
            radius: 28,
            anchor: "bbox",
        },
        allowLoop: true,
        allowNode: true,
        allowEdge: false,
        allowPort: true,
        allowBlank: true,
        allowMulti: true,
    },
    translating: {
        restrict: true,
    },
    //virtual:true,
    rotating: {
        enabled: true,
        //每次旋转的角度
        grid: 10,
    },
    // 格子属性
    grid: {
        size: 10,
        visible: true,
        type: "doubleMesh",
        args: [
            {
                color: "#d6d6d6",
                thickness: 1,
            },
            {
                color: "#c0c0c0",
                thickness: 1,
                factor: 4,
            },
        ],
    },
    scaling: {
        min: 0.2,
        max: 10,
    },
};
