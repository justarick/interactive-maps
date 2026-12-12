import { expect, test } from "./test";
import {
  addMarker,
  addRectangle,
  closePanel,
  createMap,
  editObject,
  descriptionField,
  panel,
  readStore,
  save,
  sidebar,
  treeObject,
} from "./helpers";

type Obj = { name: string; kind: string; icon?: string; color: string; showLabel?: boolean; position?: { x: number; y: number }; shape?: { type: string; points: { x: number }[] }; description: string; visible: boolean };

test.beforeEach(async ({ page }) => {
  await createMap(page, { name: "Westmark" });
});

test("Marker bearbeiten: Name, Symbol, Farbe, Label, Position", async ({ page }) => {
  await addMarker(page, { name: "Rabenfels" });
  const before = (await readStore<Obj>(page, "objects"))[0].position!;
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();

  await panel(page).getByLabel("Name", { exact: true }).fill("Burg Rabenfels");
  await panel(page).getByRole("button", { name: "Burg", exact: true }).click();
  await panel(page).locator('input[type="color"]').fill("#aa2222");
  await panel(page).getByLabel("Namen auf der Karte anzeigen").check();

  const marker = page.locator(".leaflet-marker-draggable");
  const box = (await marker.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 80, box.y + 50, { steps: 10 });
  await page.mouse.up();
  await save(page);

  const [obj] = await readStore<Obj>(page, "objects");
  expect(obj).toMatchObject({ name: "Burg Rabenfels", icon: "castle", color: "#aa2222", showLabel: true });
  expect(obj.position!.x).toBeGreaterThan(before.x);
  await expect(page.locator(".leaflet-tooltip.map-label")).toHaveText("Burg Rabenfels");
});

test("Rechteck-Ecke verschieben: nur diese Ecke wandert, weil Rechtecke Polygone sind", async ({ page }) => {
  await addRectangle(page, { name: "Wald" });
  const before = (await readStore<Obj>(page, "objects"))[0].shape!;
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();

  const vertex = page.locator(".marker-icon:not(.marker-icon-middle)").first();
  const box = (await vertex.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 40, box.y - 30, { steps: 10 });
  await page.mouse.up();
  await save(page);

  const after = (await readStore<Obj>(page, "objects"))[0].shape!;
  expect(after.type).toBe("polygon");
  const changed = after.points.filter((p, i) => JSON.stringify(p) !== JSON.stringify(before.points[i]));
  expect(changed).toHaveLength(1);
});

test("Abbrechen mit Änderungen fragt nach und verwirft alles", async ({ page }) => {
  await addMarker(page, { name: "Rabenfels" });
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await panel(page).getByLabel("Name", { exact: true }).fill("Geändert");

  await panel(page).getByRole("button", { name: "Abbrechen" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Änderungen verwerfen?" });
  await confirm.getByRole("button", { name: "Verwerfen" }).click();

  await expect(panel(page).getByRole("heading", { name: "Rabenfels" })).toBeVisible();
  expect((await readStore<Obj>(page, "objects"))[0].name).toBe("Rabenfels");
});

test("Wegnavigieren mit ungespeicherten Änderungen wird abgefangen", async ({ page }) => {
  await addMarker(page, { name: "Rabenfels" });
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await panel(page).getByLabel("Name", { exact: true }).fill("Geändert");

  await sidebar(page).getByRole("link", { name: "← Übersicht" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Seite verlassen?" });
  await confirm.getByRole("button", { name: "Abbrechen" }).click();
  await expect(panel(page).getByLabel("Name", { exact: true })).toHaveValue("Geändert");
});

test("Kurzbeschreibung: Klartext mit Zeilenumbrüchen, Feld bleibt bedienbar (Regression: 2 px hoch)", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 700 });
  await addMarker(page, { name: "Rabenfels" });
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();

  const field = descriptionField(page);
  await field.scrollIntoViewIfNeeded();
  expect((await field.boundingBox())!.height).toBeGreaterThan(60);
  await field.fill("**Alte Burg**\nZweite Zeile");
  await save(page);

  expect((await readStore<Obj>(page, "objects"))[0].description).toBe("**Alte Burg**\nZweite Zeile");
  // Kein Markdown: Die Sternchen bleiben stehen, die Zeilen bleiben getrennt.
  const text = panel(page).getByLabel("Kurzbeschreibung");
  await expect(text).toHaveText("**Alte Burg**\nZweite Zeile");
  expect((await text.boundingBox())!.height).toBeGreaterThan(30);
  await expect(panel(page).locator("strong")).toHaveCount(0);
});

test("Auge am Objekt und an der Ebene blenden auf der Karte aus", async ({ page }) => {
  await addMarker(page, { name: "Rabenfels" });
  await closePanel(page);
  const markers = page.locator(".leaflet-marker-pane .map-marker-icon");
  await expect(markers).toHaveCount(1);

  await sidebar(page).getByRole("button", { name: "„Rabenfels“ ausblenden" }).click();
  await expect(markers).toHaveCount(0);
  await expect(treeObject(page, "Rabenfels")).toHaveClass(/dimmed/);
  await sidebar(page).getByRole("button", { name: "„Rabenfels“ einblenden" }).click();
  await expect(markers).toHaveCount(1);

  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ ausblenden" }).click();
  await expect(markers).toHaveCount(0);
  expect((await readStore<Obj>(page, "objects"))[0].visible).toBe(true);
});

test("Objekt löschen fragt nach", async ({ page }) => {
  await addMarker(page, { name: "Rabenfels" });
  await panel(page).getByRole("button", { name: "Löschen" }).click();
  await page.getByRole("alertdialog", { name: "„Rabenfels“ löschen?" }).getByRole("button", { name: "Löschen" }).click();
  await expect(panel(page)).toBeHidden();
  expect(await readStore(page, "objects")).toEqual([]);
});

test("Während der Bearbeitung ist die Auswahl gesperrt", async ({ page }) => {
  await addMarker(page, { dx: -100, name: "A" });
  await addMarker(page, { dx: 100, name: "B" });
  await editObject(page, "A");
  await treeObject(page, "B").click();
  await expect(panel(page).getByRole("heading", { name: "Marker bearbeiten" })).toBeVisible();
  await expect(panel(page).getByLabel("Name", { exact: true })).toHaveValue("A");
});
