import { useCallback, useState } from "react";

const PREFIX = "interactive-maps.";

/**
 * Ein Schalter der Oberfläche, den sich der Browser merkt (localStorage), z. B. ob eine Leiste
 * eingeklappt ist. Er gehört nicht zu den Daten: kein Export, keine Änderung für den Exportstatus.
 */
export function useStoredFlag(key: string, initial: boolean): [boolean, (value: boolean) => void] {
  const [value, setValue] = useState(() => {
    const stored = localStorage.getItem(PREFIX + key);
    return stored === null ? initial : stored === "1";
  });
  const set = useCallback(
    (next: boolean) => {
      localStorage.setItem(PREFIX + key, next ? "1" : "0");
      setValue(next);
    },
    [key],
  );
  return [value, set];
}
