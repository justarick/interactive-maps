import { useLiveQuery } from "dexie-react-hooks";
import { Maximize, Minimize } from "lucide-static";
import type L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { db } from "../data/db";
import { useImageUrl } from "../data/useBlobUrl";
import type { NormRect, PlayerState } from "../domain/presentation";
import { rectToBounds, type ImageFrame } from "../map/coords";
import { MapCanvas, useImageFrame } from "../map/MapCanvas";
import { PartyMarker } from "../map/PartyMarker";
import { PlayerObjectsOverlay } from "../map/PlayerObjectsOverlay";
import { SvgIcon } from "../map/SvgIcon";
import { openChannel, type PresentationChannel } from "../presentation/channel";

/** Was zuletzt gezeigt werden soll; `nonce` erlaubt erneutes „Zeigen“ desselben Ausschnitts. */
interface Shown {
  mapId: string;
  rect: NormRect;
  nonce: number;
}

const IDLE_MS = 3000;

/**
 * Spieleransicht (Issue #6, ADR 0013): eigenes Fenster für den zweiten Bildschirm, gesteuert
 * vom Spielleiter über den BroadcastChannel. Außerhalb von AppShell: kein Willkommens-Dialog, keine
 * Warnung beim Schließen.
 */
export function PlayerPage() {
  const [shown, setShown] = useState<Shown | null>(null);
  // Abgedunkelt bleibt das zuletzt Gezeigte gemerkt, damit „Freigeben“ es zurückholt.
  const [dark, setDark] = useState(true);
  const channel = useRef<PresentationChannel | null>(null);
  const state: PlayerState = shown && !dark ? { mode: "map", mapId: shown.mapId } : { mode: "dark" };
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    document.title = "Spieleransicht – Interactive Maps";
    const ch = openChannel((message) => {
      if (message.type === "show") {
        setShown((prev) => ({ mapId: message.mapId, rect: message.rect, nonce: (prev?.nonce ?? 0) + 1 }));
        setDark(false);
      } else if (message.type === "darken") {
        setDark(true);
      } else if (message.type === "reveal") {
        const { mapId, rect } = message.fallback;
        setShown((prev) => prev ?? { mapId, rect, nonce: 1 });
        setDark(false);
      } else if (message.type === "ping") {
        ch.send({ type: "status", state: stateRef.current });
      }
    });
    channel.current = ch;
    const closing = () => ch.send({ type: "status", state: null });
    window.addEventListener("pagehide", closing);
    return () => {
      window.removeEventListener("pagehide", closing);
      ch.close();
      channel.current = null;
    };
  }, []);

  // Jeden Zustandswechsel an den Spielleiter melden.
  const stateKey = JSON.stringify(state);
  useEffect(() => {
    channel.current?.send({ type: "status", state: JSON.parse(stateKey) as PlayerState });
  }, [stateKey]);

  const idle = useIdle(IDLE_MS);

  return (
    <main className={`player-page${idle ? " idle" : ""}`} aria-label="Spieleransicht">
      {shown && !dark ? <PlayerMap shown={shown} onUserMove={() => channel.current?.send({ type: "moved" })} /> : <div className="player-dark" role="img" aria-label="Abgedunkelt" />}
      <FullscreenButton />
    </main>
  );
}

function PlayerMap({ shown, onUserMove }: { shown: Shown; onUserMove: () => void }) {
  const { mapId } = shown;
  const map = useLiveQuery(() => db.maps.get(mapId), [mapId], null);
  const layers = useLiveQuery(() => db.layers.where({ mapId }).toArray(), [mapId]);
  const objects = useLiveQuery(() => db.objects.where({ mapId }).toArray(), [mapId]);
  const imageUrl = useImageUrl(map?.imageId);
  const frame = useImageFrame(map);

  // Karte gelöscht oder noch nicht geladen: dunkel bleiben.
  if (!map || !frame || !imageUrl || !layers || !objects) return <div className="player-dark" role="img" aria-label="Abgedunkelt" />;

  return (
    <MapCanvas key={mapId} imageUrl={imageUrl} frame={frame} keepOnRotate="view">
      {(leaflet) => (
        <>
          <FitRect map={leaflet} frame={frame} rect={shown.rect} nonce={shown.nonce} />
          <PlayerObjectsOverlay map={leaflet} frame={frame} objects={objects} layers={layers} />
          <PartyMarker map={leaflet} frame={frame} position={map.partyPosition} />
          <UserMoveReporter map={leaflet} onUserMove={onUserMove} />
        </>
      )}
    </MapCanvas>
  );
}

/**
 * Meldet, wenn die Spieler selbst schwenken oder zoomen (Issue #11: „Hierhin springen“ wird
 * wieder frei). Nur Eingaben zählen, nicht das Einpassen nach einem Sprung oder eine Größenänderung.
 */
function UserMoveReporter({ map, onUserMove }: { map: L.Map; onUserMove: () => void }) {
  const report = useRef(onUserMove);
  report.current = onUserMove;
  useEffect(() => {
    const container = map.getContainer();
    const moved = () => report.current();
    map.on("dragstart", moved);
    container.addEventListener("wheel", moved, { passive: true });
    container.addEventListener("dblclick", moved);
    container.addEventListener("keydown", moved);
    return () => {
      map.off("dragstart", moved);
      container.removeEventListener("wheel", moved);
      container.removeEventListener("dblclick", moved);
      container.removeEventListener("keydown", moved);
    };
  }, [map]);
  return null;
}

/**
 * Passt den Ausschnitt bei jedem „Hierhin springen“ an; dazwischen darf frei geschwenkt werden.
 * Beim Drehen der Karte hält MapCanvas den sichtbaren Ausschnitt (keepOnRotate="view").
 */
function FitRect({ map, frame, rect, nonce }: { map: L.Map; frame: ImageFrame; rect: NormRect; nonce: number }) {
  const rectRef = useRef(rect);
  rectRef.current = rect;
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const { width, height } = frame;
  useEffect(() => {
    map.fitBounds(rectToBounds(rectRef.current, frameRef.current));
  }, [map, width, height, nonce]);
  return null;
}

function FullscreenButton() {
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  const label = fullscreen ? "Vollbild beenden" : "Vollbild";
  // Nur Symbol; die Bezeichnung steht im Tooltip (Issue #11).
  return (
    <button
      className="fullscreen-button"
      title={label}
      aria-label={label}
      onClick={() => (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
    >
      <SvgIcon svg={fullscreen ? Minimize : Maximize} />
    </button>
  );
}

/** true, wenn die Maus eine Weile nicht bewegt wurde (Button und Mauszeiger ausblenden). */
function useIdle(ms: number): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), ms);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), ms);
    };
    window.addEventListener("mousemove", wake);
    window.addEventListener("pointerdown", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("pointerdown", wake);
    };
  }, [ms]);
  return idle;
}
