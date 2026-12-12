import { useEffect } from "react";
import { createPortal } from "react-dom";

export interface OverlayState {
  title: string;
  percent: number;
  label: string;
}

/**
 * Sperrt die App während Export oder Import: liegt über allem, und der Rest der Seite ist
 * `inert` (weder Maus noch Tastatur erreichen ihn). Zeigt Fortschritt und aktuellen Datensatz.
 */
export function TransferOverlay({ state }: { state: OverlayState }) {
  useEffect(() => {
    const root = document.getElementById("root");
    root?.setAttribute("inert", "");
    return () => root?.removeAttribute("inert");
  }, []);

  const percent = Math.round(state.percent);
  return createPortal(
    <div className="transfer-overlay" role="dialog" aria-modal="true" aria-label={state.title} aria-busy="true">
      <div className="transfer-box">
        <h2>{state.title}</h2>
        <progress max={100} value={percent} aria-label="Fortschritt" />
        <div className="transfer-numbers">
          <span className="transfer-label">{state.label}</span>
          <span>{percent} %</span>
        </div>
        <p className="muted small">Bitte warten, die App ist so lange gesperrt.</p>
      </div>
    </div>,
    document.body,
  );
}
