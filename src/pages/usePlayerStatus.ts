import { useEffect, useRef, useState } from "react";
import type { NormRect, PlayerState } from "../domain/presentation";
import { openChannel, type PresentationChannel } from "../presentation/channel";

/**
 * Für den Spielleiter: was die Spieler-Ansicht gerade zeigt (null = keine offen) und Befehle an sie.
 */
export function usePlayerStatus() {
  const [state, setState] = useState<PlayerState | null>(null);
  const channel = useRef<PresentationChannel | null>(null);

  useEffect(() => {
    const ch = openChannel((message) => {
      if (message.type === "status") setState(message.state);
    });
    channel.current = ch;
    ch.send({ type: "ping" });
    return () => {
      ch.close();
      channel.current = null;
    };
  }, []);

  return {
    state,
    show: (mapId: string, rect: NormRect) => channel.current?.send({ type: "show", mapId, rect }),
    darken: () => channel.current?.send({ type: "darken" }),
  };
}
