import { db } from "./db";
import { recordChange } from "./exportState";
import type { Point } from "./types";

/**
 * Schreibzugriffe für die Präsentation am Tisch (Backlog 0003). Alle wirken sofort, ohne
 * Bearbeiten-Modus (Ausnahme von ADR 0006, siehe ADR 0013), und zählen als Änderung.
 */

export async function setLayerPlayerVisible(id: string, playerVisible: boolean): Promise<void> {
  await db.layers.update(id, { playerVisible });
  await recordChange("visibility");
}

export async function setObjectPlayerVisible(id: string, playerVisible: boolean): Promise<void> {
  await db.objects.update(id, { playerVisible });
  await recordChange("visibility");
}

/** „Alles zeigen“ / „Alles verdecken“: alle Ebenen und Objekte einer Karte. */
export async function setMapPlayerVisibility(mapId: string, playerVisible: boolean): Promise<void> {
  await db.transaction("rw", [db.layers, db.objects], async () => {
    await db.layers.where({ mapId }).modify({ playerVisible });
    await db.objects.where({ mapId }).modify({ playerVisible });
  });
  await recordChange("visibility");
}

/** Setzt oder entfernt (undefined) die Gruppenposition einer Karte. */
export async function setPartyPosition(mapId: string, position: Point | undefined): Promise<void> {
  await db.transaction("rw", db.maps, async () => {
    if (position) await db.maps.update(mapId, { partyPosition: position, updatedAt: Date.now() });
    else
      await db.maps
        .where({ id: mapId })
        .modify((m) => {
          delete m.partyPosition;
          m.updatedAt = Date.now();
        });
  });
  await recordChange("content");
}
