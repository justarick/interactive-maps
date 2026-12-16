import { Plus, Upload, X } from "lucide-static";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { db } from "../data/db";
import { useImageUrl } from "../data/useBlobUrl";
import type { MapRecord } from "../data/types";
import { search, type SearchHit } from "../domain/search";
import { ExportControls } from "./ExportControls";
import { IconButton } from "./IconButton";
import type { HandbookState } from "./HandbookPage";
import { ImportDialogs } from "./ImportDialog";
import { NewMapDialog } from "./NewMapDialog";
import { SearchResults } from "./SearchResults";
import { useSearchKeys } from "./useSearchKeys";
import { useObjectIndex } from "./useObjectIndex";
import { useTransfer } from "./useTransfer";
import { APP_VERSION } from "../version";

export function OverviewPage() {
  const maps = useLiveQuery(() => db.maps.orderBy("updatedAt").reverse().toArray());
  const index = useObjectIndex();
  const navigate = useNavigate();
  // Suchbegriff und Welt-Filter in der URL: Nach dem Öffnen eines Treffers führt "Zurück" wieder hierher.
  const [params, setParams] = useSearchParams();
  const world = params.get("welt") ?? "";
  // Eingabe als lokaler Zustand (direkt an der URL gingen beim schnellen Tippen Zeichen verloren);
  // die URL wird nachgeführt.
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  useEffect(() => {
    if ((params.get("q") ?? "") === query) return;
    const next = new URLSearchParams(params);
    if (query) next.set("q", query);
    else next.delete("q");
    setParams(next, { replace: true });
  }, [query, params, setParams]);
  const [creating, setCreating] = useState(false);
  const transfer = useTransfer();

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  // Suche über alle Kartendaten; ein gesetzter Welt-Filter grenzt sie auf diese Welt ein.
  const hits = useMemo(() => {
    if (!maps || !query.trim()) return [];
    const inWorld = world ? maps.filter((m) => m.world === world) : maps;
    const mapIds = new Set(inWorld.map((m) => m.id));
    return search(
      query,
      index.objects.filter((o) => mapIds.has(o.mapId)),
      { maps: inWorld },
    );
  }, [maps, index, query, world]);

  const openHit = (hit: SearchHit) =>
    navigate(hit.kind === "map" ? `/map/${hit.id}` : `/map/${hit.mapId}?obj=${hit.id}`);
  const keys = useSearchKeys(hits, openHit, () => setQuery(""));

  if (!maps) return null;

  const worlds = [...new Set(maps.map((m) => m.world).filter(Boolean))].sort();
  const visible = world ? maps.filter((m) => m.world === world) : maps;
  const searching = query.trim() !== "";

  return (
    <div className="page overview-page">
      <header className="toolbar">
        <h1>Karten</h1>
        <select value={world} onChange={(e) => setParam("welt", e.target.value)} aria-label="Welt-Filter">
          <option value="">Alle Welten</option>
          {worlds.map((w) => (
            <option key={w} value={w}>{w}</option>
          ))}
        </select>
        <input
          type="search"
          className="search-input"
          aria-label="Suche"
          placeholder={world ? `Suche in „${world}“ …` : "Suche in allen Karten …"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            keys.resetActive();
          }}
          onKeyDown={keys.onKeyDown}
          disabled={maps.length === 0}
        />
        <span className="spacer" />
        <IconButton icon={Plus} label="Neue Karte" hint="Bild, Name und Welt" onClick={() => setCreating(true)} />
        <ExportControls stacked />
        <IconButton
          icon={Upload}
          label="Importieren"
          hint="Export-ZIP einlesen; ersetzt alle Daten"
          onClick={transfer.pickImport}
          disabled={transfer.busy}
        />
      </header>
      {transfer.error && (
        <p className="error banner">
          {transfer.error} <IconButton icon={X} label="Meldung schließen" className="icon-button" onClick={transfer.clearError} />
        </p>
      )}

      {maps.length === 0 ? (
        <div className="empty-hint">
          <p><strong>Keine Karten gefunden.</strong></p>
          <p>
            Die Daten liegen im Browser und sind an Adresse und Port gebunden
            (<code>{location.origin}</code>). Fehlen hier Karten, die es geben sollte, wurde die
            App vermutlich über eine andere Adresse oder einen anderen Browser geöffnet.
          </p>
          <p>Lege eine neue Karte an oder importiere einen Export.</p>
          <p>
            <IconButton icon={Plus} label="Neue Karte" onClick={() => setCreating(true)} />{" "}
            <IconButton icon={Upload} label="Importieren" onClick={transfer.pickImport} disabled={transfer.busy} />
          </p>
        </div>
      ) : searching ? (
        <section className="overview-search">
          <p className="muted">
            {hits.length === 1 ? "1 Treffer" : `${hits.length} Treffer`}
            {world && <> in der Welt „{world}“</>} · ↑/↓ und Enter zum Öffnen, Esc zum Leeren
          </p>
          <SearchResults
            hits={hits}
            mapName={(id) => index.mapsById.get(id)?.name}
            onOpen={openHit}
            activeIndex={keys.activeIndex}
          />
        </section>
      ) : (
        <div className="map-grid">
          {visible.map((m) => <MapTile key={m.id} map={m} />)}
        </div>
      )}

      {creating && <NewMapDialog onClose={() => setCreating(false)} />}
      <ImportDialogs transfer={transfer} />

      <footer className="app-footer muted">
        <Link to="/handbuch" state={{ fromApp: true } satisfies HandbookState}>Handbuch</Link>
        <span>Interactive Maps {APP_VERSION}</span>
      </footer>
    </div>
  );
}

function MapTile({ map }: { map: MapRecord }) {
  const thumb = useImageUrl(map.thumbnailId);
  return (
    <Link to={`/map/${map.id}`} className="map-tile">
      {/* Die Drehung zeigt das vorhandene Vorschaubild nur gedreht an (Issue #20). */}
      <div className="map-tile-image">
        <div
          className={`map-tile-picture rotate-${map.rotation}`}
          data-rotation={map.rotation}
          style={thumb ? { backgroundImage: `url(${thumb})` } : {}}
        />
      </div>
      <div className="map-tile-caption">
        <span className="map-tile-name">{map.name}</span>
        {map.world && <span className="tag">{map.world}</span>}
      </div>
    </Link>
  );
}
