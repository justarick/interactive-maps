import { useEffect, useState } from "react";
import { isStartOfWork } from "../domain/session";

const CHANNEL = "interactive-maps-tabs";
const GREETED_KEY = "interactive-maps.greeted";
/** So lange wartet ein neuer Tab auf Antwort anderer Tabs der App. */
const ANSWER_TIMEOUT_MS = 250;

/**
 * Ist dieser Tab ein „Start“ (kein anderer Tab der App offen, noch nicht begrüßt)?
 * `null`, solange die Nachfrage bei anderen Tabs läuft. Der Tab beantwortet seinerseits
 * Nachfragen neuer Tabs, solange er offen ist.
 */
export function useStartOfWork(): boolean | null {
  const [isStart, setIsStart] = useState<boolean | null>(null);

  useEffect(() => {
    const channel = new BroadcastChannel(CHANNEL);
    let otherTabOpen = false;
    channel.onmessage = (e: MessageEvent) => {
      if (e.data === "ping") channel.postMessage("pong");
      else if (e.data === "pong") otherTabOpen = true;
    };
    channel.postMessage("ping");

    const timer = setTimeout(() => {
      const greetedInTab = sessionStorage.getItem(GREETED_KEY) === "1";
      setIsStart(isStartOfWork({ greetedInTab, otherTabOpen }));
      sessionStorage.setItem(GREETED_KEY, "1");
    }, ANSWER_TIMEOUT_MS);

    return () => {
      clearTimeout(timer);
      channel.close();
    };
  }, []);

  return isStart;
}
