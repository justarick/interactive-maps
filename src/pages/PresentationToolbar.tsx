import type L from "leaflet";
import { ChevronDown, Eye, EyeOff, Monitor, MoonStar, Navigation, RotateCcw, RotateCw, Sun, Users, UserX } from "lucide-static";
import { useEffect, useState } from "react";
import { rotateMap } from "../data/maps";
import { setMapPlayerVisibility, setPartyPosition } from "../data/presentation";
import type { Layer, MapObject, MapRecord } from "../data/types";
import { playerVisibilitySummary, statusText } from "../domain/presentation";
import { boundsToRect, fromLatLng, type ImageFrame } from "../map/coords";
import { SvgIcon } from "../map/SvgIcon";
import { openPlayerWindow } from "../presentation/channel";
import { ConfirmDialog } from "./ConfirmDialog";
import { usePlayerStatus } from "./usePlayerStatus";

interface Props {
  map: L.Map;
  record: MapRecord;
  frame: ImageFrame;
  layers: Layer[];
  objects: MapObject[];
  /** Name einer Karte für die Statuszeile. */
  mapName: (id: string) => string | undefined;
  /**
   * Während ein Objekt bearbeitet, angelegt oder gezeichnet wird, sind „Gruppe versetzen“ und
   * Drehen gesperrt.
   */
  locked: boolean;
  /** Leiste aufgeklappt (im Browser gemerkt, Issue #11). */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}

/**
 * Präsentationsleiste unten in der Mitte (Issue #6, #11): steuert die Spieleransicht für die
 * aktuell geöffnete Karte und zeigt darunter, was die Spieler gerade sehen. Eingeklappt bleibt das
 * Monitor-Symbol mit einem Statuspunkt.
 */
export function PresentationToolbar(props: Props) {
  const { map, record, frame, layers, objects, mapName, locked, expanded, onExpandedChange } = props;
  const player = usePlayerStatus();
  const [placing, setPlacing] = useState(false);
  const [confirmShowAll, setConfirmShowAll] = useState(false);
  const { leaderMoved } = player;

  useEffect(() => {
    if (locked || !expanded) setPlacing(false);
  }, [locked, expanded]);

  // Bewegt der Spielleiter seine Karte, wird „Hierhin springen“ wieder frei.
  useEffect(() => {
    map.on("movestart", leaderMoved);
    return () => {
      map.off("movestart", leaderMoved);
    };
  }, [map, leaderMoved]);

  useEffect(() => {
    if (!placing) return;
    const container = map.getContainer();
    container.classList.add("placing-marker");
    const onClick = (e: L.LeafletMouseEvent) => {
      void setPartyPosition(record.id, fromLatLng(e.latlng, frame));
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
  }, [map, placing, record.id, frame]);

  const state = player.state;
  const showsThisMap = state?.mode === "map" && state.mapId === record.id;
  const inSync = showsThisMap && player.jumpedTo === record.id;
  const summary = playerVisibilitySummary(layers, objects);
  const dot = state === null ? "none" : state.mode === "dark" ? "dark" : "map";

  if (!expanded) {
    return (
      <div className="toolbar-slot bottom">
        <button
          className="toolbar-collapsed"
          title={`Präsentationsleiste aufklappen · ${statusText(state, mapName)}`}
          aria-label="Präsentationsleiste aufklappen"
          onClick={() => onExpandedChange(true)}
        >
          <SvgIcon svg={Monitor} />
          {dot !== "none" && <span className={`status-dot ${dot}`} />}
        </button>
      </div>
    );
  }

  return (
    <div className="toolbar-slot bottom">
      <div className="presentation-toolbar" role="toolbar" aria-label="Präsentation">
        <div className="presentation-buttons">
          <ToolButton icon={Monitor} label="Spieleransicht öffnen" onClick={openPlayerWindow}
            title="Spieleransicht als eigenes Fenster öffnen (für den zweiten Bildschirm)" />
          <ToolButton
            icon={Navigation}
            label="Hierhin springen"
            disabled={state === null || inSync}
            title={
              state === null
                ? "Erst die Spieleransicht öffnen"
                : inSync
                  ? "Die Spieler sehen schon diesen Ausschnitt."
                  : "Diese Karte mit dem aktuellen Ausschnitt den Spielern zeigen"
            }
            onClick={() => player.show(record.id, boundsToRect(map.getBounds(), frame))}
          />
          {state?.mode === "map" ? (
            <ToolButton icon={MoonStar} label="Abdunkeln" title="Spieleransicht abdunkeln" onClick={player.darken} />
          ) : (
            <ToolButton
              icon={Sun}
              label="Freigeben"
              disabled={state === null}
              title={
                state === null
                  ? "Erst die Spieleransicht öffnen"
                  : "Das zuletzt Gezeigte wieder zeigen (sonst diese Karte mit dem aktuellen Ausschnitt)"
              }
              onClick={() => player.reveal(record.id, boundsToRect(map.getBounds(), frame))}
            />
          )}
          {summary !== "all" && (
            <ToolButton icon={Eye} label="Alles zeigen" onClick={() => setConfirmShowAll(true)}
              title="Alle Ebenen und Objekte dieser Karte für Spieler freigeben" />
          )}
          {summary !== "none" && (
            <ToolButton icon={EyeOff} label="Alles verdecken" onClick={() => setMapPlayerVisibility(record.id, false)}
              title="Alle Ebenen und Objekte dieser Karte vor den Spielern verbergen" />
          )}
          <ToolButton
            icon={Users}
            label="Gruppe versetzen"
            active={placing}
            disabled={locked}
            onClick={() => setPlacing(!placing)}
            title={
              locked
                ? LOCKED_HINT
                : "Danach auf die Karte klicken, um die Gruppe dorthin zu setzen · Esc zum Abbrechen"
            }
          />
          <ToolButton
            icon={UserX}
            label="Gruppe entfernen"
            disabled={!record.partyPosition}
            onClick={() => {
              setPlacing(false);
              void setPartyPosition(record.id, undefined);
            }}
            title="Gruppenposition von dieser Karte entfernen"
          />
          <ToolButton
            icon={RotateCcw}
            label="Nach links drehen"
            disabled={locked || placing}
            onClick={() => void rotateMap(record.id, "left")}
            title={rotateTitle("gegen den Uhrzeigersinn", locked, placing)}
          />
          <ToolButton
            icon={RotateCw}
            label="Nach rechts drehen"
            disabled={locked || placing}
            onClick={() => void rotateMap(record.id, "right")}
            title={rotateTitle("im Uhrzeigersinn", locked, placing)}
          />
          <button
            className="collapse-toolbar"
            title="Präsentationsleiste einklappen"
            aria-label="Präsentationsleiste einklappen"
            onClick={() => onExpandedChange(false)}
          >
            <SvgIcon svg={ChevronDown} />
          </button>
        </div>
        <p className="presentation-status" aria-live="polite">
          {placing ? "Auf die Karte klicken, um die Gruppe zu setzen · Esc zum Abbrechen" : statusText(state, mapName)}
        </p>
      </div>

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

const LOCKED_HINT = "Erst die Bearbeitung oder das Zeichnen abschließen.";

function rotateTitle(direction: string, locked: boolean, placing: boolean): string {
  if (locked) return LOCKED_HINT;
  if (placing) return "Erst die Gruppe setzen oder mit Esc abbrechen.";
  return `Karte um 90° ${direction} drehen, auch in der Spieleransicht. Marker und Regionen bleiben an ihrem Platz.`;
}

interface ToolButtonProps {
  icon: string;
  label: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}

/** Knopf nur mit Symbol; Name im Tooltip und als aria-label. */
function ToolButton({ icon, label, title, onClick, disabled, active }: ToolButtonProps) {
  return (
    <button
      className={active ? "active" : ""}
      title={`${label}: ${title}`}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <SvgIcon svg={icon} />
    </button>
  );
}
