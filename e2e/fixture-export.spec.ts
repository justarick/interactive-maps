import path from "node:path";
import { expect, test } from "./test";
import { FIXTURES, panel, readStore, sidebar, treeObject } from "./helpers";

/**
 * Dauerhafter Beispiel-Export im Format von 1.0 (Format 4, ADR 0012). Er wurde einmalig mit der
 * echten App erzeugt. NIE ersetzen oder neu erzeugen: Er stellt sicher, dass Exporte von 1.x
 * importierbar bleiben. Ändert sich das Format, muss die App diesen Export weiter lesen können.
 */
const FIXTURE_EXPORT = path.join(FIXTURES, "export-format-4.zip");

interface Obj {
  name: string;
  kind: string;
  playerVisible: boolean;
  visible: boolean;
  description: string;
  linkedMapId?: string;
  showLabel?: boolean;
  icon?: string;
  color: string;
}

test("Der Fixture-Export von 1.0 lässt sich vollständig importieren", async ({ page }) => {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Importieren" }).first().click();
  await (await chooser).setFiles(FIXTURE_EXPORT);
  await expect(page.getByRole("dialog", { name: "Import abgeschlossen" })).toContainText("2 Karten importiert.");
  await page.getByRole("dialog", { name: "Import abgeschlossen" }).getByRole("button", { name: "Schließen" }).click();

  // Karten, Ebenen, Objekte
  const maps = await readStore<{ id: string; name: string; world: string; partyPosition?: unknown }>(page, "maps");
  expect(maps.map((m) => m.name).sort()).toEqual(["Burg Rabenfels innen", "Westmark"]);
  expect(maps.every((m) => m.world === "Demowelt")).toBe(true);
  const west = maps.find((m) => m.name === "Westmark")!;
  const inner = maps.find((m) => m.name === "Burg Rabenfels innen")!;
  expect(west.partyPosition).toBeDefined();
  expect(inner.partyPosition).toBeUndefined();

  const layers = await readStore<{ name: string; visible: boolean; playerVisible: boolean }>(page, "layers");
  expect(layers.map((l) => `${l.name}|${l.visible}|${l.playerVisible}`).sort()).toEqual([
    "Ebene 1|true|false",
    "Ebene 1|true|true",
    "Geheimes|false|false",
  ]);

  const objects = await readStore<Obj>(page, "objects");
  // Format 4 kennt noch den Objekttyp „area“; der Import macht daraus Regionen (ADR 0021).
  expect(objects.map((o) => `${o.kind}:${o.name}`).sort()).toEqual([
    "marker:Burg Rabenfels",
    "marker:Schmugglerhöhle",
    "marker:Thronsaal",
    "region:Moor",
    "region:Steinkreis",
  ]);
  const burg = objects.find((o) => o.name === "Burg Rabenfels")!;
  expect(burg).toMatchObject({
    playerVisible: true,
    showLabel: true,
    icon: "castle",
    color: "#aa2222",
    linkedMapId: inner.id,
    description: "Sitz der Baronin.\nTor nachts verschlossen.",
  });
  expect(objects.filter((o) => o.playerVisible).map((o) => o.name)).toEqual(["Burg Rabenfels"]);

  // Und die Oberfläche zeigt es an.
  await page.getByRole("link", { name: /Westmark/ }).click();
  await expect(page.locator(".leaflet-image-layer")).toBeVisible();
  await treeObject(page, "Burg Rabenfels").click();
  await expect(panel(page).getByLabel("Kurzbeschreibung")).toContainText("Sitz der Baronin.");
  await expect(panel(page).getByRole("link", { name: /Karte öffnen: Burg Rabenfels innen/ })).toBeVisible();
  await expect(sidebar(page).getByRole("button", { name: "Ebene „Geheimes“ einblenden" })).toBeVisible();
  await expect(page.locator(".party-marker")).toHaveCount(1);
});
