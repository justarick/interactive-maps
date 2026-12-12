import { useLiveQuery } from "dexie-react-hooks";
import { useEffect } from "react";
import { hasAppData } from "../data/exportState";

/**
 * Warnt beim Schließen des Tabs oder Browsers, solange die App Daten enthält: Sie liegen nur im
 * Browser. Den Text bestimmt der Browser; ohne vorherige Interaktion zeigt er keine Warnung.
 */
export function useUnloadWarning() {
  const hasData = useLiveQuery(hasAppData) ?? false;
  useEffect(() => {
    if (!hasData) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasData]);
}
