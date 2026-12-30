/**
 * 本地展示模式标记。
 * 独立组件运行在宿主页面中时由 Viewer 打开，用于控制动画、声音等展示行为；
 * 设计器画布中保持关闭，避免编辑时自动播放。
 */
let runtimeMode = false;

export function setRuntimeMode(value: boolean) {
  runtimeMode = value;
}

export function isRuntimeMode() {
  return runtimeMode;
}
