import { highlight, type SearchHit } from "../domain/search";

const KIND_LABEL = { marker: "Marker", region: "Region", map: "Karte" } as const;
const KIND_ICON = { marker: "●", region: "▰", map: "🗺" } as const;

interface Props {
  hits: SearchHit[];
  /** Kartenname je Treffer anzeigen (Übersicht), in der Karte weglassen. */
  mapName?: (mapId: string) => string | undefined;
  /** Hinweis je Treffer, z. B. "ausgeblendet". */
  note?: (hit: SearchHit) => string | undefined;
  onOpen: (hit: SearchHit) => void;
  activeIndex?: number;
}

export function SearchResults({ hits, mapName, note, onOpen, activeIndex }: Props) {
  if (hits.length === 0) return <p className="muted search-empty">Keine Treffer.</p>;
  return (
    <ul className="search-results">
      {hits.map((hit, i) => {
        const extra = note?.(hit);
        return (
          <li key={`${hit.kind}:${hit.id}`}>
            <button
              className={`search-hit${i === activeIndex ? " active" : ""}`}
              onClick={() => onOpen(hit)}
            >
              <span className="search-hit-head">
                <span className="search-hit-icon">{KIND_ICON[hit.kind]}</span>
                <span className="search-hit-name"><Highlighted text={hit.name} terms={hit.terms} /></span>
                <span className="search-hit-meta">
                  {KIND_LABEL[hit.kind]}
                  {mapName && hit.kind !== "map" && <> · {mapName(hit.mapId) ?? "?"}</>}
                  {extra && <> · {extra}</>}
                </span>
              </span>
              {hit.world && (
                <span className="search-hit-snippet">
                  <Highlighted text={hit.world} terms={hit.terms} />
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Highlighted({ text, terms }: { text: string; terms: string[] }) {
  return (
    <>
      {highlight(text, terms).map((part, i) =>
        part.match ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>,
      )}
    </>
  );
}
