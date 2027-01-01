/* eslint-disable react-refresh/only-export-components -- 命令式打开的独立弹窗，组件与打开函数放在一起便于维护 */
import { createRoot } from "react-dom/client";
import { Modal, InputNumber, Form } from "antd";
import { useState } from "react";
import { translate } from "/@/utils/translate";

export interface GridAlignResult {
  row: number;
  col: number;
}

interface GridAlignDialogProps {
  open: boolean;
  onOk: (result: GridAlignResult) => void;
  onCancel: () => void;
}

/**
 * 网格对齐（阵列排列）对话框：将选中节点按 N 行 × M 列排布。
 */
function GridAlignDialog({ open, onOk, onCancel }: GridAlignDialogProps) {
  const [row, setRow] = useState<number | null>(2);
  const [col, setCol] = useState<number | null>(2);

  return (
    <Modal
      title={translate("editor.gridInfo")}
      width={280}
      centered
      open={open}
      okText={translate("system.confirm")}
      cancelText={translate("system.cancel")}
      onOk={() => {
        if (row == null || col == null || row < 1 || col < 1) {
          return;
        }
        onOk({ row, col });
      }}
      onCancel={onCancel}
      destroyOnHidden
    >
      <Form layout="vertical" style={{ marginBottom: 0 }}>
        <Form.Item label={translate("editor.gridRow")} style={{ marginBottom: 8 }}>
          <InputNumber
            min={1}
            max={20}
            precision={0}
            style={{ width: "100%" }}
            value={row}
            onChange={(value) => setRow(value)}
          />
        </Form.Item>
        <Form.Item label={translate("editor.gridColumn")} style={{ marginBottom: 0 }}>
          <InputNumber
            min={1}
            max={20}
            precision={0}
            style={{ width: "100%" }}
            value={col}
            onChange={(value) => setCol(value)}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

/** 打开网格对齐对话框，确认返回行列数，取消返回 null。 */
export function openGridAlignDialog(): Promise<GridAlignResult | null> {
  return new Promise((resolve) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const unmount = () => {
      root.unmount();
      container.remove();
    };

    root.render(
      <GridAlignDialog
        open
        onOk={(result) => {
          unmount();
          resolve(result);
        }}
        onCancel={() => {
          unmount();
          resolve(null);
        }}
      />
    );
  });
}

export default openGridAlignDialog;
