import { ChevronsLeft, ChevronsRight } from "lucide-static";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SvgIcon } from "../map/SvgIcon";

const OPEN_DELAY = 150;
const CLOSE_DELAY = 300;

/** Breiten in px; die Werkzeugleisten zentrieren sich zwischen festgehefteten Leisten. */
export const SIDEBAR_WIDTH = 300;
export const OBJECT_PANEL_WIDTH = 380;
export const STRIP_WIDTH = 32;

interface Props {
  side: "left" | "right";
  /** Name für die Knöpfe, z. B. „Seitenleiste“. */
  name: string;
  pinned: boolean;
  onPinnedChange: (pinned: boolean) => void;
  /** Offen halten und nicht einklappbar (z. B. während einer Bearbeitung). */
  forceOpen?: boolean;
  /** Zusätzlicher Inhalt im eingeklappten Streifen. */
  strip?: ReactNode;
  children: ReactNode;
}

/**
 * Seitliche Leiste über der Karte (Backlog 0008): festgeheftet oder eingeklappt zu einem Streifen.
 * Eingeklappt klappt sie beim Hovern verzögert auf und wieder zu; Fokus darin oder ein laufendes
 * Ziehen halten sie offen. Der Inhalt bleibt eingehängt, damit sein Zustand erhalten bleibt.
 */
export function SidePanel({ side, name, pinned, onPinnedChange, forceOpen = false, strip, children }: Props) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const hoverTo = (next: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setHovered(next);
      // Verschwindet das fokussierte Element (z. B. ein Knopf nach dem Klick), meldet der Browser kein
      // blur. Darum beim Schließen nachsehen, ob der Fokus wirklich noch in der Leiste liegt.
      if (!next) setFocused(!!root.current?.contains(document.activeElement));
    }, next ? OPEN_DELAY : CLOSE_DELAY);
  };

  const open = pinned || forceOpen || hovered || focused || dragging;
  const [collapseSymbol, expandSymbol] = side === "left" ? [ChevronsLeft, ChevronsRight] : [ChevronsRight, ChevronsLeft];

  return (
    <div
      ref={root}
      className={`side-panel ${side} ${pinned ? "pinned" : "collapsed"}`}
      onMouseEnter={() => hoverTo(true)}
      onMouseLeave={() => hoverTo(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
    >
      {!pinned && (
        <div className="side-strip">
          <button
            className="icon-button"
            title={`${name} aufklappen`}
            aria-label={`${name} aufklappen`}
            onClick={() => onPinnedChange(true)}
          >
            <SvgIcon svg={expandSymbol} />
          </button>
          {strip}
        </div>
      )}
      <div className="side-content" hidden={!open}>
        {pinned && !forceOpen && (
          <button
            className="icon-button pin-toggle"
            title={`${name} einklappen`}
            aria-label={`${name} einklappen`}
            onClick={() => {
              setHovered(false);
              setFocused(false);
              onPinnedChange(false);
            }}
          >
            <SvgIcon svg={collapseSymbol} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
