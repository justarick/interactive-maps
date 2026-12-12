import { useLiveQuery } from "dexie-react-hooks";
import type L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { db } from "../data/db";
import { useImageUrl } from "../data/useBlobUrl";
import type { NormRect, PlayerState } from "../domain/presentation";
import { rectToBounds } from "../map/coords";
import { MapCanvas } from "../map/MapCanvas";
import { PartyMarker } from "../map/PartyMarker";
import { PlayerObjectsOverlay } from "../map/PlayerObjectsOverlay";
import { openChannel, type PresentationChannel } from "../presentation/channel";

/** Was zuletzt gezeigt werden soll; `nonce` erlaubt erneutes „Zeigen“ desselben Ausschnitts. */
interface Shown {
  mapId: string;
  rect: NormRect;
  nonce: number;
}

const IDLE_MS = 3000;

/**
 * Spieler-Ansicht (Backlog 0003, ADR 0013): eigenes Fenster für den zweiten Bildschirm, gesteuert
 * vom Spielleiter über den BroadcastChannel. Außerhalb von AppShell: kein Willkommens-Dialog, keine
 * Warnung beim Schließen.
 */
export function PlayerPage() {
  const [shown, setShown] = useState<Shown | null>(null);
  const channel = useRef<PresentationChannel | null>(null);
  const state: PlayerState = shown ? { mode: "map", mapId: shown.mapId } : { mode: "dark" };
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    document.title = "Spieler-Ansicht – Interactive Maps";
    const ch = openChannel((message) => {
      if (message.type === "show") {
        setShown((prev) => ({ mapId: message.mapId, rect: message.rect, nonce: (prev?.nonce ?? 0) + 1 }));
      } else if (message.type === "darken") {
        setShown(null);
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
    <main className={`player-page${idle ? " idle" : ""}`} aria-label="Spieler-Ansicht">
      {shown ? <PlayerMap shown={shown} /> : <div className="player-dark" role="img" aria-label="Abgedunkelt" />}
      <FullscreenButton />
    </main>
  );
}

function PlayerMap({ shown }: { shown: Shown }) {
  const { mapId } = shown;
  const map = useLiveQuery(() => db.maps.get(mapId), [mapId], null);
  const layers = useLiveQuery(() => db.layers.where({ mapId }).toArray(), [mapId]);
  const objects = useLiveQuery(() => db.objects.where({ mapId }).toArray(), [mapId]);
  const imageUrl = useImageUrl(map?.imageId);

  // Karte gelöscht oder noch nicht geladen: dunkel bleiben.
  if (!map || !imageUrl || !layers || !objects) return <div className="player-dark" role="img" aria-label="Abgedunkelt" />;

  return (
    <MapCanvas key={mapId} imageUrl={imageUrl} width={map.width} height={map.height} zoomControl={false}>
      {(leaflet) => (
        <>
          <FitRect map={leaflet} width={map.width} height={map.height} rect={shown.rect} nonce={shown.nonce} />
          <PlayerObjectsOverlay map={leaflet} width={map.width} height={map.height} objects={objects} layers={layers} />
          <PartyMarker map={leaflet} width={map.width} height={map.height} position={map.partyPosition} />
        </>
      )}
    </MapCanvas>
  );
}

/** Passt den Ausschnitt bei jedem „Zeigen“ an; dazwischen darf frei geschwenkt werden. */
function FitRect({ map, width, height, rect, nonce }: { map: L.Map; width: number; height: number; rect: NormRect; nonce: number }) {
  const rectRef = useRef(rect);
  rectRef.current = rect;
  useEffect(() => {
    map.fitBounds(rectToBounds(rectRef.current, width, height));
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
  return (
    <button
      className="fullscreen-button"
      onClick={() => (fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
    >
      {fullscreen ? "Vollbild beenden" : "Vollbild"}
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
