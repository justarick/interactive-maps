import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ImportDialogs } from "./ImportDialog";
import { useExportStatus } from "./useExportStatus";
import { useStartOfWork } from "./useStartOfWork";
import { useTransfer } from "./useTransfer";
import { useUnloadWarning } from "./useUnloadWarning";
import { WelcomeDialog } from "./WelcomeDialog";

/** Rahmen um alle Seiten: Willkommens-Dialog beim Start und Warnung beim Schließen. */
export function AppShell() {
  useUnloadWarning();
  const isStart = useStartOfWork();
  const [dismissed, setDismissed] = useState(false);
  const { status } = useExportStatus();
  const transfer = useTransfer();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <>
      <Outlet />
      {isStart && !dismissed && (
        <WelcomeDialog
          status={status}
          onClose={() => setDismissed(true)}
          onImport={() => {
            setDismissed(true);
            transfer.pickImport();
          }}
          onHandbook={() => {
            setDismissed(true);
            if (location.pathname !== "/handbuch") {
              navigate("/handbuch#datensicherung", { state: { fromApp: true } });
            }
          }}
        />
      )}
      {transfer.error && (
        <p className="error banner floating">
          {transfer.error}{" "}
          <button className="icon-button" onClick={transfer.clearError} aria-label="Meldung schließen">✕</button>
        </p>
      )}
      <ImportDialogs transfer={transfer} />
    </>
  );
}
