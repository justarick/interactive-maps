import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { readExportState } from "../data/exportState";
import { exportStatus, type ExportState, type ExportStatus } from "../domain/exportState";

/** Exportstatus, live aus der Datenbank; `now` tickt jede Minute für „vor … Min.“. */
export function useExportStatus(): { status: ExportStatus | undefined; state: ExportState | undefined; now: Date } {
  const state = useLiveQuery(readExportState);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  // Bei jeder Änderung des Status auch die Uhrzeit auffrischen (z. B. direkt nach einem Export).
  useEffect(() => setNow(new Date()), [state]);
  return { status: state && exportStatus(state), state, now };
}
