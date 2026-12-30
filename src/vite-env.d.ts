/// <reference types="vite/client" />

declare module "*.module.less" {
  const classes: Record<string, string>;
  export default classes;
}

declare module "*.less" {
  const content: string;
  export default content;
}

declare module "*.svg" {
  const src: string;
  export default src;
}

declare module "*.png" {
  const src: string;
  export default src;
}

declare module "*.gif" {
  const src: string;
  export default src;
}

declare module "*.jpg" {
  const src: string;
  export default src;
}

interface Window {
  LWDesign?: {
    definePlugin: (plugin: unknown) => unknown;
    setHideBuiltin?: (hide?: boolean) => void;
    setHiddenGroups?: (groups?: string[]) => void;
    setGroupHidden?: (group: string, hidden?: boolean) => void;
  };
}

/** 结构未定的对象，优先于 any。也可从 `/@/types/loose` 显式导入。 */
type LooseValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | LooseObject
  | LooseObject[];
interface LooseObject {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}
type LooseArray = unknown[];
type LooseFn = (...args: unknown[]) => unknown;
