import { expect, test } from "./test";
import { addLayer, addMarker, closePanel, createMap, editObject, panel, readStore, save, sidebar, treeLayer } from "./helpers";

type Layer = { id: string; name: string; order: number };
type Obj = { name: string; layerId: string };

test.beforeEach(async ({ page }) => {
  await createMap(page, { name: "Westmark" });
});

/** Listeneintrag einer Ebene samt ihrer Objekte. */
const layerItem = (page: Parameters<typeof readStore>[0], name: string) =>
  sidebar(page).locator("li", {
    has: page.locator(".layer-row", { has: page.getByText(name, { exact: true }) }),
  });

/** ID einer Ebene über ihren Namen. */
async function layerId(page: Parameters<typeof readStore>[0], name: string) {
  return (await readStore<Layer>(page, "layers")).find((l) => l.name === name)!.id;
}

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

test("Ebene löschen: Inhalte löschen entfernt alle Objekte der Ebene", async ({ page }) => {
  await addLayer(page, "Geheim");
  await addMarker(page, { dx: -100, name: "Rabenfels", layer: "Ebene 1" });
  await addMarker(page, { dx: 100, name: "Versteck", layer: "Geheim" });
  await closePanel(page);

  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ löschen" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Ebene löschen" });
  await expect(dialog).toContainText("1 Objekt wird gelöscht.");
  await dialog.getByRole("button", { name: "Ebene löschen" }).click();

  expect((await readStore<Obj>(page, "objects")).map((o) => o.name)).toEqual(["Versteck"]);
});

test("Ebene löschen: Verschieben legt Objekte auf die Ziel-Ebene", async ({ page }) => {
  await addLayer(page, "Ziel");
  await addMarker(page, { name: "Rabenfels", layer: "Ebene 1" });
  await closePanel(page);

  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ löschen" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Ebene löschen" });
  await dialog.getByRole("radio", { name: /Verschieben nach/ }).check();
  await expect(dialog).toContainText("1 Objekt liegt danach auf „Ziel“.");
  await dialog.getByRole("button", { name: "Ebene löschen" }).click();

  const [layer] = await readStore<Layer>(page, "layers");
  expect(layer.name).toBe("Ziel");
  expect((await readStore<Obj>(page, "objects"))[0].layerId).toBe(layer.id);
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

test("Objekt erscheint genau einmal, unter seiner Ebene", async ({ page }) => {
  await addLayer(page, "Geheim");
  await addMarker(page, { name: "Versteck", layer: "Geheim" });
  await closePanel(page);
  await expect(sidebar(page).locator(".object-row", { hasText: "Versteck" })).toHaveCount(1);
  await expect(layerItem(page, "Geheim")).toContainText("Versteck");
});

test("Objekt per Ziehen am Griff in eine andere Ebene verschieben, ohne Bearbeiten", async ({ page }) => {
  await addLayer(page, "Geheim");
  await addMarker(page, { name: "Rabenfels", layer: "Ebene 1" });
  await closePanel(page);

  await sidebar(page).getByLabel("„Rabenfels“ in eine andere Ebene ziehen").dragTo(treeLayer(page, "Geheim"));

  const geheim = await layerId(page, "Geheim");
  await expect.poll(async () => (await readStore<Obj>(page, "objects"))[0].layerId).toBe(geheim);
  await expect(layerItem(page, "Geheim")).toContainText("Rabenfels");
});

test("Während ein Objekt bearbeitet wird, lässt sich kein Objekt in eine andere Ebene ziehen", async ({ page }) => {
  await addLayer(page, "Geheim");
  await addMarker(page, { name: "Rabenfels", layer: "Ebene 1" });
  await editObject(page, "Rabenfels");
  await expect(sidebar(page).getByLabel("„Rabenfels“ in eine andere Ebene ziehen")).toHaveAttribute("draggable", "false");
});

test("Ebene im Objekt-Panel ändern; ausgeblendete Ebene blendet das Objekt aus", async ({ page }) => {
  await addLayer(page, "Geheim");
  await addMarker(page, { name: "Rabenfels", layer: "Ebene 1" });
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await panel(page).getByRole("combobox", { name: "Ebene" }).selectOption({ label: "Geheim" });
  await save(page);
  expect((await readStore<Obj>(page, "objects"))[0].layerId).toBe(await layerId(page, "Geheim"));
  await closePanel(page);

  const markers = page.locator(".leaflet-marker-pane .map-marker-icon");
  await expect(markers).toHaveCount(1);
  await sidebar(page).getByRole("button", { name: "Ebene „Geheim“ ausblenden" }).click();
  await expect(markers).toHaveCount(0);
});
