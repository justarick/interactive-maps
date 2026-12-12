import { useCallback, useEffect, useRef, useState } from "react";
import type { NormRect, PlayerState } from "../domain/presentation";
import { openChannel, type PresentationChannel } from "../presentation/channel";

/**
 * Für den Spielleiter: was die Spieleransicht gerade zeigt (null = keine offen) und Befehle an sie.
 * `jumpedTo` ist die Karte des letzten „Hierhin springen“, solange sich seitdem keines der beiden
 * Fenster bewegt hat (Backlog 0008).
 */
export function usePlayerStatus() {
  const [state, setState] = useState<PlayerState | null>(null);
  const [jumpedTo, setJumpedTo] = useState<string | null>(null);
  const channel = useRef<PresentationChannel | null>(null);

  useEffect(() => {
    const ch = openChannel((message) => {
      if (message.type === "status") setState(message.state);
      else if (message.type === "moved") setJumpedTo(null);
    });
    channel.current = ch;
    ch.send({ type: "ping" });
    return () => {
      ch.close();
      channel.current = null;
    };
  }, []);

  const show = useCallback((mapId: string, rect: NormRect) => {
    channel.current?.send({ type: "show", mapId, rect });
    setJumpedTo(mapId);
  }, []);
  const darken = useCallback(() => channel.current?.send({ type: "darken" }), []);
  /** „Freigeben“: Ob die Spieler danach dasselbe sehen wie der Spielleiter, ist offen. */
  const reveal = useCallback((mapId: string, rect: NormRect) => {
    channel.current?.send({ type: "reveal", fallback: { mapId, rect } });
    setJumpedTo(null);
  }, []);
  /** Der Spielleiter hat seine Karte bewegt. */
  const leaderMoved = useCallback(() => setJumpedTo(null), []);

  return { state, jumpedTo, show, darken, reveal, leaderMoved };
}
