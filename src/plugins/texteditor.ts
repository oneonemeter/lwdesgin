import { Graph, ToolItem, EdgeView, Point } from "@antv/x6";

export function dbclickedit(theme?: LooseObject) {
    /** EditableCellTool：组态相关类 */
    class EditableCellTool extends ToolItem<
        EdgeView,
        EditableCellToolOptions
    > {
        private editorContent: HTMLInputElement | null = null;
        private editorParent: HTMLDivElement | null = null;

        render() {
            super.render();
            const cell = this.cell;
            let x: number;
            let y: number;
            let width: number;
            let height: number;
            let fillInput = "white";
            let fontsize = 10;
            let fontColor = "#000000";
            let nowText = "";
            if (cell.isNode()) {
                const position = cell.position();
                const size = cell.size();
                const zoom = this.graph.zoom();
                // 编辑器使用 fixed 定位，必须换算成 client 坐标；
                // 同时使用转换后的矩形尺寸，保证缩放后仍与节点框完全重合。
                const rect = this.graph.localToClient(
                    position.x,
                    position.y,
                    size.width,
                    size.height
                );
                if (typeof cell.attr("body/fill") == "string") {
                    fillInput = cell.attr("body/fill");
                } else {
                    const stops: LooseObject = cell.attr("body/fill");
                    fillInput = stops.stops[0].color;
                }
                nowText = cell.attr("text/textWrap/text") || "";
                fontsize =
                    Number(cell.attr("text/fontSize") ?? 14) * zoom;
                fontColor = cell.attr("text/fill");
                x = rect.x;
                y = rect.y;
                width = rect.width;
                height = rect.height;
            } else {
                // 边的编辑点来自 graph 坐标，同样需要转换成 client 坐标。
                const local = this.graph.graphToLocal(
                    this.options.x,
                    this.options.y
                );
                const client = this.graph.localToClient(local.x, local.y);
                x = client.x - 40;
                y = client.y - 20;
                width = 80;
                height = 40;
            }

            const editorParent = document.createElement("div");

            editorParent.style.position = "fixed";
            editorParent.style.left = `${x}px`;
            editorParent.style.top = `${y}px`;
            editorParent.style.width = `${width}px`;
            editorParent.style.height = `${height}px`;
            editorParent.style.display = `flex`;
            editorParent.style.justifyContent = `center`;
            editorParent.style.alignItems = `center`;
            editorParent.style.zIndex = `1000`;
            editorParent.className = "lw-editable-cell-editor";
            editorParent.dataset.cellId = cell.id;

            this.editorContent = document.createElement("input");
            if (
                fillInput == "transparent" ||
                fillInput.slice(fillInput.length - 2) != "ff"
            ) {
                fillInput = "white";
            }
            this.editorContent.maxLength = 16;
            this.editorContent.style.width = "100%";
            this.editorContent.style.margin = "auto";
            this.editorContent.style.outline = "none";
            this.editorContent.style.textAlign = "center";
            this.editorContent.style.backgroundColor = fillInput;
            this.editorContent.style.fontSize = fontsize + "px";
            this.editorContent.style.color = fontColor;
            this.editorContent.style.border = cell.isEdge()
                ? "1px solid #ccc"
                : "none";
            this.editorContent.style.fontFamily =
                "Arial, helvetica, sans-serif";
            this.editorContent.style.textAnchor = "middle";
            this.editorContent.style.whiteSpace = "pre";

            this.editorContent.selectionStart = 0; // 选中开始位置
            this.editorContent.selectionEnd = this.editorContent.value.length; // 获取输入框里的长度。

            editorParent.appendChild(this.editorContent);
            // body 上不会受到图容器/工具栏父级布局的影响，fixed 坐标才能与 node 对齐。
            document.body.appendChild(editorParent);
            this.editorParent = editorParent;

            this.editorContent.value = nowText;
            this.editorContent.onkeydown = (e) => {
                if (e.key !== "Enter") {
                    e.stopPropagation();
                }
            };
            // cell.attr('text/textWrap/text', "")
            this.init();
            return this;
        }

        init = () => {
            const cell = this.cell;
            this.editorContent!.onchange = (e: LooseObject) => {
                // e.preventDefault()
                if (this.editorContent && e && e.target) {
                    const textData = e.target.value.slice(0, 16);
                    if (this.editorContent?.parentElement) {
                        this.editorContent.parentElement.innerText =
                            textData || "";
                    }
                    if (cell.isNode()) {
                        cell.attr("text/textWrap/text", textData);
                    } else if (cell.isEdge()) {
                        cell.appendLabel({
                            attrs: {
                                text: {
                                    text: textData,
                                },
                            },
                        });
                    }
                }
            };
            setTimeout(() => {
                this.editorContent!.focus();
            });
            document.addEventListener("mousedown", this.onMouseDown);
            // this.graph.on("blank:click",this.onMouseDown);
            //  this.graph.off("node:moved")
            document.addEventListener("keydown", this.onKeyDown);
            this.editorContent?.addEventListener("mousemove", this.onMouseMove);

            this.editorContent?.addEventListener(
                "dbclick",
                this.onMouseDbclick
            );
        };

        remove() {
            document.removeEventListener("mousedown", this.onMouseDown);
            document.removeEventListener("keydown", this.onKeyDown);
            this.editorContent?.removeEventListener("mousemove", this.onMouseMove);
            this.editorContent?.removeEventListener("dbclick", this.onMouseDbclick);
            this.editorParent?.remove();
            this.editorParent = null;
            return super.remove();
        }

        onMouseDown = (e) => {
            const cell = this.cell;

            if (e.target == this.editorContent) {
                // e.target.focus();
                e.stopPropagation();
            } else {
                cell.removeTools();
                document.removeEventListener("mousedown", this.onMouseDown);
                //this.cell.data.moveable = true
                this.editorContent?.removeEventListener(
                    "mousemove",
                    this.onMouseMove
                );
                this.editorContent?.removeEventListener(
                    "doubleClick",
                    this.onMouseDbclick
                );
            }
        };
        onMouseMove = (e) => {
            const cell = this.cell;
            //  this.cell.data.moveable = false
            e.stopPropagation();
        };
        onMouseDbclick = (e) => {
            e.stopPropagation();
        };
        onKeyDown = (e) => {
            if (e.key === "Enter") {
                this.cell.removeTools();
            }
        };

        getDistance() {
            const cell = this.cell;
            if (cell.isEdge()) {
                const targetPoint = cell.getTargetPoint();
                const cross = cell
                    .getSourceNode()!
                    .getBBox()
                    .intersectsWithLineFromCenterToPoint(targetPoint)!;
                const p = new Point(this.options.x, this.options.y);
                return p.distance(cross);
            }
            return 0;
        }
    }

    EditableCellTool.config({
        tagName: "div",
        isSVGElement: false,
    });

    interface EditableCellToolOptions {
        x: number;
        y: number;
        tagName?: string;
        isSVGElement?: boolean;
    }

    /* 继承自定义工具类 */
    Graph.registerEdgeTool("editableCell", EditableCellTool, true);
    Graph.registerNodeTool("editableCell", EditableCellTool, true);
}
