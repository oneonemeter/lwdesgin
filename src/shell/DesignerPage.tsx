import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Button,
  ConfigProvider,
  Layout,
  message,
  Popconfirm,
  theme as antdTheme,
  Tooltip,
} from "antd";
import {
  CloseOutlined,
  DownloadOutlined,
  FileImageOutlined,
  MoonOutlined,
  SunOutlined,
  TranslationOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { Cell, Node } from "@antv/x6";
import { cloneDeep } from "lodash";
import locale from "/@/locale";
import { defaultConfig, type AppConfig } from "/@/options/appOptions";
import { PageBar } from "./PageBar";
import EditorGraph from "/@/components/editor/graph";
import { ToolBarEx } from "/@/components/editor/ToolBar";
import { ConfigPanel } from "/@/components/editor/ConfigPanel";
import { MenuEx } from "/@/components/editor/Menu";
import { ControlBar } from "/@/components/editor/ControlBar";
import Viewer from "/@/components/viewer";
import { useDesignerHost } from "/@/host/DesignerHost";
import StencilEx, { reloadBuiltinPlugins } from "/@/plugins/index";
import { Canvas3DStage } from "/@/components/canvas3d/Canvas3DStage";
import { Operate } from "/@/components/editor/graph/operate";
import {
  DESIGNER_DARK_BG,
  drawDesignerBackground,
  setDesignerTheme,
} from "/@/components/editor/graph/designerTheme";
import type { BackgroundOptions } from "@antv/x6/lib/registry/background";
import {
  Command,
  GraphCellEvent,
  GraphEdgeEvent,
  GraphEvent,
  GraphNodeEvent,
  SelectType,
} from "/@/common/constants";
import { dismissGroup } from "/@/components/editor/Menu/groupComponent";
import editorStyles from "/@/components/editor/index.module.less";
import styles from "./designer.module.less";
import { translate } from "/@/utils/translate";
import { normalizePageRuntime } from "/@/runtime";
import { downloadProjectFile, parseProjectFile } from "/@/utils/projectFile";
import { readProjectTextFromImageFile } from "/@/utils/imageProject";


const { Content, Sider } = Layout;

interface DesignerWorkspaceProps {
  /** 导入的工程配置；不传时创建默认空白工程 */
  initialConfig?: AppConfig;
  /** 导入新工程后通知外层重建整个工作区 */
  onReplaceProject?: (config: AppConfig) => void;
}

/**
 * 单体组态工作区：中间画布与右侧属性；页签栏右侧支持工程导入导出、亮/暗换肤与中英文切换
 */
function DesignerWorkspace(props: DesignerWorkspaceProps) {
  const initialConfigRef = useRef(props.initialConfig);
  const [ready, setReady] = useState(false);
  const [themeMode, setThemeMode] = useState<"light" | "dark">(() => {
    const importedTheme = props.initialConfig?.pages?.[0]?.runtime?.theme;
    if (importedTheme === "dark" || importedTheme === "light") {
      return importedTheme;
    }
    if (
      typeof localStorage !== "undefined" &&
      localStorage.getItem("lw-theme") === "dark"
    ) {
      return "dark";
    }
    return "light";
  });
  const [lang, setLang] = useState(() => locale.intl().getLang());
  const [pageIndex, setPageIndex] = useState(0);
  const [, refreshPages] = useState(0);
  const [selectType, setSelectType] = useState(SelectType.Page);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [canPaste, setCanPaste] = useState(false);
  const [canDismiss, setCanDismiss] = useState(false);
  const [canGroup, setCanGroup] = useState(false);
  const [parentNode, setParentNode] = useState<Cell>();
  const [currentNode, setCurrentNode] = useState<Node | null>(null);
  const [selectedNodes, setSelectedNodes] = useState<Cell[] | null>(null);
  const [previewConfig, setPreviewConfig] = useState<AppConfig | null>(null);
  const operate = Operate.getInstance();
  const designerHost = useDesignerHost();

  const savePageData = (index: number) => {
    const graph = EditorGraph.graph;
    const appConfig = EditorGraph.appConfig;
    if (!graph || !appConfig?.pages?.[index]) return;
    appConfig.pages[index].pageData = graph.toJSON();
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const exportProject = async () => {
    const appConfig = EditorGraph.appConfig;
    if (!appConfig) return;
    savePageData(pageIndex);
    try {
      const fileName = await downloadProjectFile(appConfig);
      message.success(
        translate("shell.project.exportSuccess", { name: fileName })
      );
    } catch (error) {
      console.error("Export project failed:", error);
      message.error(translate("shell.project.exportFailed"));
    }
  };

  const importProjectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    let input: string | Uint8Array;
    const isImageFile =
      file.type.startsWith("image/") || /\.png$/i.test(file.name);
    if (isImageFile) {
      let embedded: string | null;
      try {
        embedded = await readProjectTextFromImageFile(file);
      } catch {
        embedded = null;
      }
      if (!embedded) {
        message.error(translate("project.error.image"));
        return;
      }
      input = embedded;
    } else {
      try {
        input = new Uint8Array(await file.arrayBuffer());
      } catch {
        message.error(translate("project.error.format"));
        return;
      }
    }
    const result = await parseProjectFile(input);
    if ("error" in result) {
      message.error(translate(result.error));
      return;
    }
    const imported = result.config;
    props.onReplaceProject?.(imported);
    message.success(
      translate("shell.project.importSuccess", { title: imported.title })
    );
  };

  const loadPage = (index: number) => {
    const graph = EditorGraph.graph;
    const appConfig = EditorGraph.appConfig;
    if (!graph || !appConfig?.pages?.[index]) return;
    EditorGraph.pageIndex = index;
    graph.fromJSON(appConfig.pages[index].pageData || { cells: [] });
    graph.cleanSelection?.();
  };

  const switchPage = (nextIndex: number) => {
    const pages = EditorGraph.appConfig?.pages;
    if (!pages || nextIndex === pageIndex || nextIndex < 0 || nextIndex >= pages.length) {
      return;
    }
    savePageData(pageIndex);
    setPageIndex(nextIndex);
    setCurrentNode(null);
    setSelectType(SelectType.Page);
    loadPage(nextIndex);
  };

  const addPage = () => {
    const appConfig = EditorGraph.appConfig;
    if (!appConfig?.pages) return;
    savePageData(pageIndex);
    const nextIndex = appConfig.pages.length;
    appConfig.pages.push({
      title: translate("shell.page.defaultTitle", { index: nextIndex + 1 }),
      pageData: null,
      runtime: {
        variables: [],
        events: [],
        watchers: [],
        sources: [],
        theme: themeMode,
        fit: "contain",
      },
    });
    setPageIndex(nextIndex);
    setCurrentNode(null);
    setSelectType(SelectType.Page);
    loadPage(nextIndex);
    refreshPages((value) => value + 1);
  };

  const removePage = (index: number) => {
    const appConfig = EditorGraph.appConfig;
    const pages = appConfig?.pages;
    if (!pages || pages.length <= 1) return;
    pages.splice(index, 1);
    const nextIndex = Math.min(index, pages.length - 1);
    setPageIndex(nextIndex);
    setCurrentNode(null);
    setSelectType(SelectType.Page);
    loadPage(nextIndex);
    refreshPages((value) => value + 1);
  };

  const renamePage = (index: number, title: string) => {
    const page = EditorGraph.appConfig?.pages?.[index];
    if (!page || !title.trim()) return;
    page.title = title.trim();
    refreshPages((value) => value + 1);
  };

  const openPreview = () => {
    const graph = EditorGraph.graph;
    const appConfig = EditorGraph.appConfig;
    if (!graph || !appConfig) return;
    savePageData(pageIndex);
    const nextConfig = cloneDeep(appConfig);
    if (designerHost.onPreview) {
      designerHost.onPreview(nextConfig, pageIndex);
      return;
    }
    setPreviewConfig(nextConfig);
  };

  const closePreview = () => setPreviewConfig(null);

  /** 同步界面皮肤：html 标记 + 设计画布背景与网格 */
  const applyThemeToCanvas = useCallback((mode: "light" | "dark") => {
    setDesignerTheme(mode);
    document.body.style.background = mode === "dark" ? DESIGNER_DARK_BG : "";
    const graph = EditorGraph.graph;
    if (!graph) return;
    const background =
      (EditorGraph.appConfig?.pages?.[pageIndex]?.options?.scroller
        ?.background as BackgroundOptions) || {};
    drawDesignerBackground(graph, {
      ...background,
      size: {
        width: EditorGraph.appConfig.resolution.width,
        height: EditorGraph.appConfig.resolution.height,
      },
    });
    (graph as unknown as { drawGrid?: () => void }).drawGrid?.();
  }, [pageIndex]);

  useEffect(() => {
    if (!ready) return;
    applyThemeToCanvas(themeMode);
  }, [ready, themeMode, applyThemeToCanvas]);

  const toggleTheme = () => {
    const next = themeMode === "dark" ? "light" : "dark";
    setThemeMode(next);
    try {
      localStorage.setItem("lw-theme", next);
    } catch {
      // 存储不可用时仅切换本次会话
    }
    // 当前页面的大屏主题跟随整体换肤，预览时背景与组件配色保持一致
    const page = EditorGraph.appConfig?.pages?.[pageIndex];
    if (page) {
      page.runtime = normalizePageRuntime({ ...(page.runtime ?? {}), theme: next });
      refreshPages((value) => value + 1);
    }
  };

  const toggleLang = () => {
    const next = lang === "en" ? "zh-CN" : "en";
    locale.intl().use(next);
    setLang(next);
    // 重新实例化内置组件，让组件名称与属性字段按新语言刷新
    reloadBuiltinPlugins();
  };

  useEffect(() => {
    if (!previewConfig) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPreviewConfig(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewConfig]);

  const handleClick = (name: string) => {
    if (!EditorGraph.graph) return;
    if (name === Command.Preview) {
      openPreview();
      return;
    }
    operate.handleClick(name);
    const graph = EditorGraph.graph;
    switch (name) {
      case Command.dismissGroup: {
        const cells = graph.getSelectedCells();
        if (cells.length > 0) {
          cells.forEach((cell) => {
            if (cell.getChildren()) dismissGroup(cell);
          });
        } else if (parentNode) {
          dismissGroup(parentNode);
        }
        break;
      }
      case Command.ToFront:
        graph.getSelectedCells().forEach((cell) => cell.toFront());
        break;
      case Command.ToBack:
        graph.getSelectedCells().forEach((cell) => cell.toBack());
        break;
      case Command.Copy:
      case Command.Cut:
        setCanPaste(!graph.isClipboardEmpty());
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    locale.intl();
    const appConfig = initialConfigRef.current
      ? cloneDeep(initialConfigRef.current)
      : defaultConfig();
    if (!initialConfigRef.current) {
      appConfig.title = translate("shell.designerTitle");
    }
    const stencilEx = new StencilEx();
    let disposed = false;

    stencilEx.register().then(() => {
      if (disposed) return;
      if (!document.getElementById("container")) {
        throw new Error(translate("shell.containerNotReady"));
      }
      const graph = EditorGraph.init(appConfig);
      EditorGraph.bindEvent();
      const stencilElement = stencilEx.load(graph);
      EditorGraph.stencilEx = stencilEx;
      document.getElementById("stencil")?.appendChild(stencilElement);

      const historyChange = () => {
        setCanUndo(graph.canUndo());
        setCanRedo(graph.canRedo());
        setCanPaste(!graph.isClipboardEmpty());
      };
      graph.on("history:change", historyChange);

      graph.on(GraphNodeEvent.onContextMenu, (args) => {
        setSelectType(SelectType.Node);
        setCurrentNode(args.node);
        setSelectedNodes(graph.getSelectedCells());
        const children = args.node.getChildren();
        if (children?.length) {
          setParentNode(args.node);
          setCanDismiss(true);
        } else if (args.node.getParent()) {
          setParentNode(args.node.getParent());
          setCanDismiss(true);
        } else {
          setCanDismiss(false);
        }
        setCanGroup(graph.getSelectedCells().length > 1);
        EditorGraph.showMenu(
          args.e.clientX,
          args.e.clientY,
          args.node.getZIndex() || 1
        );
      });
      graph.on(GraphEdgeEvent.onContextMenu, (args) => {
        setCurrentNode(null);
        setSelectType(SelectType.Edge);
        setCanGroup(graph.getSelectedCells().length > 1);
        setCanDismiss(graph.getSelectedCellCount() > 0);
        EditorGraph.showMenu(args.e.clientX, args.e.clientY, args.edge.getZIndex() || 1);
      });
      graph.on(GraphEvent.onContextMenu, (args) => {
        setCurrentNode(null);
        setSelectType(SelectType.Page);
        setCanGroup(graph.getSelectedCells().length > 1);
        setCanDismiss(graph.getSelectedCellCount() > 0);
        EditorGraph.showMenu(args.e.clientX, args.e.clientY);
      });
      graph.on(GraphCellEvent.onMouseDown, (args) => {
        const cells = graph.getSelectedCells();
        if (cells.findIndex((cell) => cell === args.cell) === -1 && !args.e.ctrlKey) {
          graph.resetSelection(args.cell);
        }
      });

      setReady(true);
      requestAnimationFrame(() => {
        const wrap = document.getElementById("pannel");
        if (wrap) graph.resize(wrap.clientWidth, wrap.clientHeight);
      });
    }).catch((err) => {
      console.error(err);
      message.error(String((err as Error)?.message || err || translate("shell.initFailed")));
    });

    return () => {
      disposed = true;
      EditorGraph.stencilEx?.dispose?.();
      document.getElementById("stencil")?.replaceChildren();
      if (EditorGraph.graph) {
        EditorGraph.unbindEvent();
        EditorGraph.graph.dispose();
      }
    };
  }, []);

  return (
    <ConfigProvider
      locale={locale.intl().getAntdLocale()}
      theme={{
        algorithm:
          themeMode === "dark"
            ? antdTheme.darkAlgorithm
            : antdTheme.defaultAlgorithm,
      }}
    >
      <div className={styles.page}>
      <div id="minimap" style={{ display: "none" }} />
      <div id="menu" style={{ display: "none" }}>
        {ready && (
          <MenuEx
            type={selectType}
            canDismiss={canDismiss}
            canPaste={canPaste}
            canRedo={canRedo}
            canUndo={canUndo}
            canGroup={canGroup}
            currentNode={currentNode}
            selectedNodes={selectedNodes}
            handleClick={handleClick}
          />
        )}
      </div>
      <Layout className={editorStyles.layout}>
        <Layout
          className={editorStyles.content}
          style={{ display: "flex", height: "100%" }}
        >
          <Sider
            theme={themeMode}
            width={260}
            className={editorStyles.leftSider}
          >
            <div id="stencil" className={editorStyles.stencil} />
          </Sider>
          <Content className={`${editorStyles.panel} ${styles.centerColumn}`}>
            {ready && (
              <PageBar
                pages={EditorGraph.appConfig?.pages ?? []}
                currentIndex={pageIndex}
                onSwitch={switchPage}
                onAdd={addPage}
                onRemove={removePage}
                onRename={renamePage}
                extra={
                  <>
                    <Popconfirm
                      title={translate("shell.project.importConfirm")}
                      okText={translate("system.confirm")}
                      cancelText={translate("system.cancel")}
                      onConfirm={() => fileInputRef.current?.click()}
                    >
                      <Button size="small" icon={<UploadOutlined />}>
                        {translate("shell.project.import")}
                      </Button>
                    </Popconfirm>
                    <Button
                      size="small"
                      icon={<DownloadOutlined />}
                      onClick={exportProject}
                    >
                      {translate("shell.project.export")}
                    </Button>
                    <Button
                      size="small"
                      icon={<FileImageOutlined />}
                      onClick={() => handleClick(Command.SavePng)}
                    >
                      {translate("shell.project.exportImage")}
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".lwd,.png,application/octet-stream,image/png"
                      style={{ display: "none" }}
                      onChange={importProjectFile}
                    />
                    <Tooltip
                      title={translate(
                        themeMode === "dark"
                          ? "appearance.toLight"
                          : "appearance.toDark"
                      )}
                    >
                      <Button
                        size="small"
                        icon={
                          themeMode === "dark" ? (
                            <SunOutlined />
                          ) : (
                            <MoonOutlined />
                          )
                        }
                        onClick={toggleTheme}
                      >
                        {translate(
                          themeMode === "dark"
                            ? "appearance.light"
                            : "appearance.dark"
                        )}
                      </Button>
                    </Tooltip>
                    <Tooltip
                      title={translate(
                        lang === "en"
                          ? "appearance.switchToZh"
                          : "appearance.switchToEn"
                      )}
                    >
                      <Button
                        size="small"
                        icon={<TranslationOutlined />}
                        onClick={toggleLang}
                      >
                        {lang === "en" ? "ZH" : "EN"}
                      </Button>
                    </Tooltip>
                  </>
                }
              />
            )}
            <div className={editorStyles.toolbar}>
              {ready && (
                <ToolBarEx
                  canPaste={canPaste}
                  canRedo={canRedo}
                  canUndo={canUndo}
                  handleClick={handleClick}
                />
              )}
            </div>
            <div id="pannel" className={styles.canvasHost}>
              {/* 页面整体保持 2D 平面；3D 场景由画布内的「3D 视口」组件独立渲染 */}
              <Canvas3DStage mode="2d" className={styles.canvas}>
                <div id="container" className={styles.canvas} />
              </Canvas3DStage>
              {ready && <ControlBar />}
            </div>
          </Content>
          <Sider theme={themeMode} className={editorStyles.config} width={330}>
            {ready && <ConfigPanel key={pageIndex} pageIndex={pageIndex} />}
          </Sider>
        </Layout>
      </Layout>
      {previewConfig && (
        <div className={styles.previewOverlay}>
          <Viewer
            appConfig={previewConfig}
            pageIndex={pageIndex}
            runtime
            containerId="preview-container"
          />
          <Button
            className={styles.previewExit}
            type="primary"
            icon={<CloseOutlined />}
            onClick={closePreview}
          >
            {translate("shell.previewExit")}
          </Button>
        </div>
      )}
      </div>
    </ConfigProvider>
  );
}

export interface DesignerPageProps {
  /** 初始工程配置；不传时创建默认空白工程 */
  initialConfig?: AppConfig;
}

/**
 * 单体组态页：管理工程文件的导入导出，导入后重建工作区加载新工程
 */
export function DesignerPage({ initialConfig }: DesignerPageProps = {}) {
  const [session, setSession] = useState<{ key: number; config?: AppConfig }>({
    key: 0,
    config: initialConfig,
  });
  return (
    <DesignerWorkspace
      key={session.key}
      initialConfig={session.config}
      onReplaceProject={(config) =>
        setSession((previous) => ({
          key: previous.key + 1,
          config,
        }))
      }
    />
  );
}
