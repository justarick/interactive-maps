import { useState, type DragEvent } from "react";
import { addLayer, renameLayer, reorderLayers, setActiveLayer, setLayerVisible } from "../data/layers";
import { moveObjectToLayer, setObjectVisible } from "../data/objects";
import { setLayerPlayerVisible, setObjectPlayerVisible } from "../data/presentation";
import type { Layer, MapObject, MapRecord } from "../data/types";
import { isObjectVisible } from "../domain/layers";
import { Check, ChevronDown, ChevronRight, Eye, EyeOff, GripVertical, Pencil, Plus, Trash2, X } from "lucide-static";
import { SvgIcon } from "../map/SvgIcon";
import { DeleteLayerDialog } from "./DeleteLayerDialog";
import { PLAYER_SYMBOL } from "./playerSymbol";

interface Props {
  map: MapRecord;
  layers: Layer[];
  objects: MapObject[];
  selectedId: string | null;
  /** Während ein Objekt bearbeitet wird, sind Auswahlwechsel, Ebenen-Löschen und das Verschieben von Objekten gesperrt. */
  selectionLocked: boolean;
  onSelect: (id: string) => void;
}

type DropTarget = { id: string; position: "before" | "after" };

/**
 * Seitenleisten-Baum: Ebenen → zugehörige Objekte (alphabetisch), jeweils mit Auge und Schalter
 * „für Spieler“ (Backlog 0003; wirkt sofort wie das Auge, ADR 0013).
 * Ebenen: umbenennen (Stift), löschen (Papierkorb), sortieren (Drag & Drop am Griff).
 * Objekte: per Drag & Drop am Griff in eine andere Ebene legen; wirkt sofort (ADR 0011).
 */
export function LayerTree({ map, layers, objects, selectedId, selectionLocked, onSelect }: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<Layer | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [draggedObject, setDraggedObject] = useState<MapObject | null>(null);
  const [dropLayerId, setDropLayerId] = useState<string | null>(null);
  const layersById = new Map(layers.map((l) => [l.id, l]));
  const isLastLayer = layers.length <= 1;


  function toggleCollapsed(id: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function commitRename() {
    if (!renaming) return;
    if (renaming.name.trim()) await renameLayer(renaming.id, renaming.name);
    setRenaming(null);
  }

  function onDragOver(e: DragEvent, layer: Layer) {
    if (!dragId) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const position = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
    if (dropTarget?.id !== layer.id || dropTarget.position !== position) {
      setDropTarget({ id: layer.id, position });
    }
  }

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    if (dragId && dropTarget && dragId !== dropTarget.id) {
      const ids = layers.map((l) => l.id).filter((id) => id !== dragId);
      const at = ids.indexOf(dropTarget.id) + (dropTarget.position === "after" ? 1 : 0);
      ids.splice(at, 0, dragId);
      await reorderLayers(ids);
    }
    setDragId(null);
    setDropTarget(null);
  }

  function onObjectDragOver(e: DragEvent, layer: Layer) {
    if (!draggedObject) return;
    e.preventDefault();
    if (dropLayerId !== layer.id) setDropLayerId(layer.id);
  }

  async function onObjectDrop(e: DragEvent, layer: Layer) {
    if (!draggedObject) return;
    e.preventDefault();
    const obj = draggedObject;
    setDraggedObject(null);
    setDropLayerId(null);
    if (obj.layerId !== layer.id) await moveObjectToLayer(obj.id, layer.id);
  }

  return (
    <section className="layer-tree">
      <div className="section-title">
        <span>Ebenen</span>
        <button onClick={() => addLayer(map.id)} title="Ebene hinzufügen" aria-label="Ebene hinzufügen"><SvgIcon svg={Plus} /></button>
      </div>
      <ul>
        {layers.map((layer) => {
          const children = objects
            .filter((o) => o.layerId === layer.id)
            .sort((a, b) => a.name.localeCompare(b.name, "de"));
          const isCollapsed = collapsed.has(layer.id);
          const isRenaming = renaming?.id === layer.id;
          const drop = dropTarget?.id === layer.id && dragId !== layer.id ? dropTarget.position : null;
          const dropInto = dropLayerId === layer.id && draggedObject?.layerId !== layer.id;
          return (
            <li
              key={layer.id}
              className={dropInto ? "drop-into" : undefined}
              onDragOver={(e) => onObjectDragOver(e, layer)}
              onDrop={(e) => onObjectDrop(e, layer)}
            >
              <div
                className={[
                  "tree-row layer-row",
                  layer.id === map.activeLayerId ? "active" : "",
                  dragId === layer.id ? "dragging" : "",
                  drop ? `drop-${drop}` : "",
                ].join(" ")}
                onClick={() => !isRenaming && setActiveLayer(map.id, layer.id)}
                title="Klicken, um diese Ebene als aktive Ebene für neue Objekte zu wählen"
                onDragOver={(e) => onDragOver(e, layer)}
                onDrop={onDrop}
              >
                <span
                  className="drag-handle"
                  draggable={!isRenaming}
                  title="Ziehen, um die Reihenfolge zu ändern"
                  aria-label={`Ebene „${layer.name}“ verschieben`}
                  onClick={(e) => e.stopPropagation()}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", layer.id);
                    setDragId(layer.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setDropTarget(null);
                  }}
                >
                  <SvgIcon svg={GripVertical} />
                </span>
                <button
                  className="tree-toggle"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCollapsed(layer.id);
                  }}
                  title={isCollapsed ? "Aufklappen" : "Zuklappen"}
                  aria-label={`Ebene „${layer.name}“ ${isCollapsed ? "aufklappen" : "zuklappen"}`}
                >
                  {children.length === 0 ? null : <SvgIcon svg={isCollapsed ? ChevronRight : ChevronDown} />}
                </button>
                <EyeButton
                  label={`Ebene „${layer.name}“`}
                  visible={layer.visible}
                  onToggle={() => setLayerVisible(layer.id, !layer.visible)}
                />
                <PlayerButton
                  label={`Ebene „${layer.name}“`}
                  visible={layer.playerVisible}
                  onToggle={() => setLayerPlayerVisible(layer.id, !layer.playerVisible)}
                />
                {isRenaming ? (
                  <form
                    className="rename-form"
                    onClick={(e) => e.stopPropagation()}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void commitRename();
                    }}
                  >
                    <input
                      aria-label="Name der Ebene"
                      value={renaming.name}
                      autoFocus
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setRenaming({ id: layer.id, name: e.target.value })}
                      onKeyDown={(e) => e.key === "Escape" && setRenaming(null)}
                    />
                    <button type="submit" className="icon-button" title="Übernehmen" aria-label="Umbenennen übernehmen" disabled={!renaming.name.trim()}><SvgIcon svg={Check} /></button>
                    <button type="button" className="icon-button" title="Abbrechen" aria-label="Umbenennen abbrechen" onClick={() => setRenaming(null)}><SvgIcon svg={X} /></button>
                  </form>
                ) : (
                  <>
                    <span className="tree-label">{layer.name}</span>
                    <span className="tree-count">{children.length}</span>
                    <span className="row-actions">
                      <button
                        className="icon-button"
                        title="Ebene umbenennen"
                        aria-label={`Ebene „${layer.name}“ umbenennen`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenaming({ id: layer.id, name: layer.name });
                        }}
                      >
                        <SvgIcon svg={Pencil} />
                      </button>
                      <button
                        className="icon-button"
                        title={
                          isLastLayer
                            ? "Die letzte Ebene kann nicht gelöscht werden."
                            : selectionLocked
                              ? "Während ein Objekt bearbeitet wird, können keine Ebenen gelöscht werden."
                              : "Ebene löschen"
                        }
                        aria-label={`Ebene „${layer.name}“ löschen`}
                        disabled={isLastLayer || selectionLocked}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleting(layer);
                        }}
                      >
                        <SvgIcon svg={Trash2} />
                      </button>
                    </span>
                  </>
                )}
              </div>
              {!isCollapsed && children.length > 0 && (
                <ul>
                  {children.map((obj) => {
                    const shown = isObjectVisible(obj, layersById);
                    return (
                      <li key={obj.id}>
                        <div
                          className={[
                            "tree-row object-row",
                            obj.id === selectedId ? "selected" : "",
                            shown ? "" : "dimmed",
                            selectionLocked && obj.id !== selectedId ? "locked" : "",
                          ].join(" ")}
                          onClick={() => !selectionLocked && onSelect(obj.id)}
                        >
                          <span
                            className="drag-handle object-handle"
                            draggable={!selectionLocked}
                            title={
                              selectionLocked
                                ? "Während ein Objekt bearbeitet wird, lässt sich nichts verschieben."
                                : "Ziehen, um das Objekt in eine andere Ebene zu legen"
                            }
                            aria-label={`„${obj.name}“ in eine andere Ebene ziehen`}
                            onClick={(e) => e.stopPropagation()}
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", obj.id);
                              setDraggedObject(obj);
                            }}
                            onDragEnd={() => {
                              setDraggedObject(null);
                              setDropLayerId(null);
                            }}
                          >
                            <SvgIcon svg={GripVertical} />
                          </span>
                          <EyeButton
                            label={`„${obj.name}“`}
                            visible={obj.visible}
                            onToggle={() => setObjectVisible(obj.id, !obj.visible)}
                          />
                          <PlayerButton
                            label={`„${obj.name}“`}
                            visible={obj.playerVisible}
                            onToggle={() => setObjectPlayerVisible(obj.id, !obj.playerVisible)}
                          />
                          <span className="kind-dot" style={{ background: obj.color }}>
                            {obj.kind === "marker" ? "●" : "▰"}
                          </span>
                          <span className="tree-label">{obj.name}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {deleting && (
        <DeleteLayerDialog
          layer={deleting}
          layers={layers}
          objects={objects}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}

function EyeButton({ label, visible, onToggle }: { label: string; visible: boolean; onToggle: () => void }) {
  return (
    <button
      className={`eye${visible ? "" : " off"}`}
      title={`${label} ${visible ? "ausblenden" : "einblenden"}`}
      aria-label={`${label} ${visible ? "ausblenden" : "einblenden"}`}
      aria-pressed={visible}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <SvgIcon svg={visible ? Eye : EyeOff} />
    </button>
  );
}

/** Schalter „für Spieler“: Personengruppe, aus = blass und durchgestrichen. */
function PlayerButton({ label, visible, onToggle }: { label: string; visible: boolean; onToggle: () => void }) {
  return (
    <button
      className={`player-toggle${visible ? "" : " off"}`}
      title={`${label} für Spieler ${visible ? "verbergen" : "zeigen"}`}
      aria-label={`${label} für Spieler ${visible ? "verbergen" : "zeigen"}`}
      aria-pressed={visible}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      dangerouslySetInnerHTML={{ __html: PLAYER_SYMBOL }}
    />
  );
}
