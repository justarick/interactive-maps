import type { ReactNode } from "react";
import { createPortal } from "react-dom";

interface Props {
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, children, confirmLabel, danger, onConfirm, onCancel }: Props) {
  // Portal: Der Dialog liegt über allem, auch wenn er aus einer Leiste über der Karte kommt.
  return createPortal(
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <div className="modal" role="alertdialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
        <div className="modal-actions">
          <button onClick={onCancel} autoFocus>Abbrechen</button>
          <button className={danger ? "danger" : ""} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
