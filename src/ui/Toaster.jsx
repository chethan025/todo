import { useEffect, useState } from "react";
import Icon from "./Icon";

// Shows messages sent as "app:toast" events: errors from reportSaveError()
// (lib/errors.js) as a plain string, or { text, kind: "info", action:
// { label, run } } for notices such as "Task deleted · Undo" (lib/undo.js).
export default function Toaster() {
  const [toasts, setToasts] = useState([]);
  const dismiss = (id) => setToasts((all) => all.filter((x) => x.id !== id));

  useEffect(() => {
    const onToast = (e) => {
      const id = Date.now() + Math.random();
      const t = typeof e.detail === "string" ? { text: e.detail } : e.detail;
      setToasts((all) => [...all.slice(-3), { id, ...t }]);
      setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), t.action ? 8000 : 6000);
    };
    window.addEventListener("app:toast", onToast);
    return () => window.removeEventListener("app:toast", onToast);
  }, []);

  return (
    <div className="toaster" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind === "info" ? "info" : ""}`}>
          <span>{t.text}</span>
          {t.action && (
            <button type="button" className="btn btn-ghost btn-sm toast-action"
              onClick={() => { dismiss(t.id); t.action.run(); }}>
              {t.action.label}
            </button>
          )}
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
