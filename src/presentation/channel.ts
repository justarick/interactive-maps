import { parseMessage, type PresentationMessage } from "../domain/presentation";

/**
 * Verbindung zwischen dem Fenster des Spielleiters und der Spieleransicht (ADR 0013):
 * BroadcastChannel desselben Origins, ohne Server.
 */
const CHANNEL_NAME = "interactive-maps-presentation";

/** Fester Fenstername: Ein zweites Öffnen holt dasselbe Fenster nach vorn. */
const PLAYER_WINDOW_NAME = "interactive-maps-spieler";

export const PLAYER_PATH = "/spieler";

export interface PresentationChannel {
  send: (message: PresentationMessage) => void;
  close: () => void;
}

/** Öffnet den Kanal; gültige Nachrichten gehen an `onMessage`. */
export function openChannel(onMessage: (message: PresentationMessage) => void): PresentationChannel {
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (e) => {
    const message = parseMessage(e.data);
    if (message) onMessage(message);
  };
  return {
    send: (message) => channel.postMessage(message),
    close: () => channel.close(),
  };
}

/** Öffnet die Spieleransicht oder holt das schon offene Fenster nach vorn, ohne es neu zu laden. */
export function openPlayerWindow(): void {
  // Leere Adresse: Ein vorhandenes Fenster mit diesem Namen wird nur zurückgegeben, nicht neu geladen.
  const win = window.open("", PLAYER_WINDOW_NAME);
  if (!win) return;
  // Hash-Router (ADR 0014): gleiche Seite der App, nur mit „#/spieler“.
  if (win.location.href === "about:blank") win.location.href = playerUrl();
  win.focus();
}

/** Adresse der Spieleransicht, passend zur aktuellen Adresse der App (auch unter einem Unterpfad). */
export function playerUrl(): string {
  return new URL(`#${PLAYER_PATH}`, window.location.href).href;
}
