import { Check, Undo2, X } from "lucide-react";

interface ToastProps {
  message: string;
  onClose: () => void;
  action?: { label: string; onClick: () => void };
  tone?: "success" | "error";
}

export function Toast({ message, onClose, action, tone = "success" }: ToastProps) {
  return (
    <div className={`toast toast-${tone}`} role={tone === "error" ? "alert" : "status"}>
      {tone === "success" ? <Check size={18} /> : <X size={18} />}
      <span>{message}</span>
      {action && (
        <button className="toast-action" onClick={action.onClick}>
          <Undo2 size={15} /> {action.label}
        </button>
      )}
      {!action && <button className="icon-button" aria-label="Dismiss" onClick={onClose}><X size={16} /></button>}
    </div>
  );
}
