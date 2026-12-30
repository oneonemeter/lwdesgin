import type { ReactNode } from "react";
import styles from "./EditorRow.module.less";

interface EditorRowProps {
  label: ReactNode;
  children: ReactNode;
}

/** 复杂属性编辑器与基础 AttributeField 保持一致的两列布局 */
export function EditorRow({ label, children }: EditorRowProps) {
  return (
    <div className={styles.field}>
      <div className={styles.label}>{label}</div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}

export default EditorRow;
