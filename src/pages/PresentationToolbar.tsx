import type L from "leaflet";
import { useEffect, useState } from "react";
import { setMapPlayerVisibility, setPartyPosition } from "../data/presentation";
import type { MapRecord } from "../data/types";
import { statusText } from "../domain/presentation";
import { boundsToRect, fromLatLng } from "../map/coords";
import { openPlayerWindow } from "../presentation/channel";
import { ConfirmDialog } from "./ConfirmDialog";
import { usePlayerStatus } from "./usePlayerStatus";

interface Props {
  map: L.Map;
  record: MapRecord;
  /** Name einer Karte für die Statuszeile. */
  mapName: (id: string) => string | undefined;
  /** Während ein Objekt bearbeitet oder angelegt wird, ist „Gruppe versetzen“ gesperrt. */
  placingLocked: boolean;
}

/**
 * Präsentationsleiste über der Karte (Backlog 0003): steuert die Spieler-Ansicht für die aktuell
 * geöffnete Karte und zeigt, was die Spieler gerade sehen.
 */
export function PresentationToolbar({ map, record, mapName, placingLocked }: Props) {
  const player = usePlayerStatus();
  const [placing, setPlacing] = useState(false);
  const [confirmShowAll, setConfirmShowAll] = useState(false);
  const { width, height } = record;

  useEffect(() => {
    if (placingLocked) setPlacing(false);
  }, [placingLocked]);

  useEffect(() => {
    if (!placing) return;
    const container = map.getContainer();
    container.classList.add("placing-marker");
    const onClick = (e: L.LeafletMouseEvent) => {
      void setPartyPosition(record.id, fromLatLng(e.latlng, width, height));
      setPlacing(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPlacing(false);
    map.once("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      container.classList.remove("placing-marker");
      map.off("click", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [map, placing, record.id, width, height]);

  return (
    <div className="presentation-toolbar" role="toolbar" aria-label="Präsentation">
      <div className="presentation-buttons">
        <button onClick={openPlayerWindow} title="Spieler-Ansicht als eigenes Fenster öffnen (für den zweiten Bildschirm)">
          Spieler-Ansicht öffnen
        </button>
        <button
          onClick={() => player.show(record.id, boundsToRect(map.getBounds(), width, height))}
          title="Diese Karte mit dem aktuellen Ausschnitt den Spielern zeigen"
        >
          Zeigen
        </button>
        <button onClick={player.darken} title="Spieler-Ansicht abdunkeln">
          Abdunkeln
        </button>
        <button onClick={() => setConfirmShowAll(true)} title="Alle Ebenen und Objekte dieser Karte für Spieler freigeben">
          Alles zeigen
        </button>
        <button onClick={() => setMapPlayerVisibility(record.id, false)} title="Alle Ebenen und Objekte dieser Karte vor den Spielern verbergen">
          Alles verdecken
        </button>
        <button
          className={placing ? "active" : ""}
          disabled={placingLocked}
          onClick={() => setPlacing(!placing)}
          title={
            placingLocked
              ? "Erst die Bearbeitung des Objekts abschließen."
              : "Danach auf die Karte klicken, um die Gruppe dorthin zu setzen · Esc zum Abbrechen"
          }
        >
          Gruppe versetzen
        </button>
        <button
          disabled={!record.partyPosition}
          onClick={() => {
            setPlacing(false);
            void setPartyPosition(record.id, undefined);
          }}
          title="Gruppenposition von dieser Karte entfernen"
        >
          Gruppe entfernen
        </button>
      </div>
      <p className="presentation-status" aria-live="polite">
        {placing ? "Auf die Karte klicken, um die Gruppe zu setzen · Esc zum Abbrechen" : statusText(player.state, mapName)}
      </p>

      {confirmShowAll && (
        <ConfirmDialog
          title="Alles für Spieler zeigen?"
          confirmLabel="Alles zeigen"
          onCancel={() => setConfirmShowAll(false)}
          onConfirm={async () => {
            await setMapPlayerVisibility(record.id, true);
            setConfirmShowAll(false);
          }}
        >
          <p>Alle Ebenen und Objekte dieser Karte werden für die Spieler sichtbar.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
