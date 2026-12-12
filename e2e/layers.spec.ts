import { expect, test } from "@playwright/test";
import { addLayer, addMarker, closePanel, createMap, readStore, sidebar, treeLayer } from "./helpers";

type Layer = { id: string; name: string; order: number };
type Obj = { name: string; layerIds: string[] };

test.beforeEach(async ({ page }) => {
  await createMap(page, { name: "Westmark" });
});

test("Neue Ebenen werden durchnummeriert und lassen sich umbenennen", async ({ page }) => {
  await addLayer(page);
  await expect(treeLayer(page, "Ebene 2")).toBeVisible();
  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 2“ umbenennen" }).click();
  await sidebar(page).getByLabel("Name der Ebene").fill("Städte");
  await sidebar(page).getByRole("button", { name: "Umbenennen übernehmen" }).click();
  await expect(treeLayer(page, "Städte")).toBeVisible();

  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ umbenennen" }).click();
  await sidebar(page).getByLabel("Name der Ebene").fill("Gelände");
  await sidebar(page).getByLabel("Name der Ebene").press("Enter");
  expect((await readStore<Layer>(page, "layers")).map((l) => l.name).sort()).toEqual(["Gelände", "Städte"]);
});

test("Die letzte Ebene kann nicht gelöscht werden", async ({ page }) => {
  await expect(sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ löschen" })).toBeDisabled();
});

test("Ebene löschen: Inhalte löschen behält Objekte auf anderen Ebenen", async ({ page }) => {
  await addLayer(page, "Geheim");
  await addMarker(page, { dx: -100, name: "Nur Ebene 1", layers: ["Ebene 1"] });
  await addMarker(page, { dx: 100, name: "Beide", layers: ["Ebene 1", "Geheim"] });
  await closePanel(page);

  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ löschen" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Ebene löschen" });
  await expect(dialog).toContainText("1 Objekt wird gelöscht, 1 bleibt auf anderen Ebenen.");
  await dialog.getByRole("button", { name: "Ebene löschen" }).click();

  const objects = await readStore<Obj>(page, "objects");
  expect(objects.map((o) => o.name)).toEqual(["Beide"]);
  expect(objects[0].layerIds).toHaveLength(1);
});

test("Ebene löschen: Verschieben legt Objekte auf die Ziel-Ebene", async ({ page }) => {
  await addLayer(page, "Ziel");
  await addMarker(page, { name: "Rabenfels", layers: ["Ebene 1"] });
  await closePanel(page);

  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ löschen" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Ebene löschen" });
  await dialog.getByRole("radio", { name: /Verschieben nach/ }).check();
  await expect(dialog).toContainText("1 Objekt liegt danach auf „Ziel“.");
  await dialog.getByRole("button", { name: "Ebene löschen" }).click();

  const [layer] = await readStore<Layer>(page, "layers");
  expect(layer.name).toBe("Ziel");
  expect((await readStore<Obj>(page, "objects"))[0].layerIds).toEqual([layer.id]);
});

test("Ebenen per Ziehen umsortieren", async ({ page }) => {
  await addLayer(page, "Oben");
  await sidebar(page)
    .getByLabel("Ebene „Oben“ verschieben")
    .dragTo(sidebar(page).getByLabel("Ebene „Ebene 1“ verschieben"));
  await expect
    .poll(async () => (await readStore<Layer>(page, "layers")).sort((a, b) => a.order - b.order).map((l) => l.name))
    .toEqual(["Oben", "Ebene 1"]);
});

test("Objekt auf zwei Ebenen bleibt sichtbar, solange eine Ebene sichtbar ist", async ({ page }) => {
  await addLayer(page, "Geheim");
  await addMarker(page, { name: "Beide", layers: ["Ebene 1", "Geheim"] });
  await closePanel(page);
  const markers = page.locator(".leaflet-marker-pane .map-marker-icon");

  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ ausblenden" }).click();
  await expect(markers).toHaveCount(1);
  await sidebar(page).getByRole("button", { name: "Ebene „Geheim“ ausblenden" }).click();
  await expect(markers).toHaveCount(0);
});
