import { expect, test } from "./test";
import { addMarker, clickMap, createMap, mapPoint, panel, readStore, tool, treeObject } from "./helpers";

test.beforeEach(async ({ page }) => {
  await createMap(page, { name: "Westmark" });
});

test("Marker setzen: Dialog schlägt fortlaufende Namen vor", async ({ page }) => {
  await addMarker(page, { dx: -100 });
  await expect(panel(page).getByRole("heading", { name: "Marker" })).toBeVisible();

  await tool(page, "Marker").click();
  await clickMap(page, 100, 0);
  await expect(page.getByRole("dialog", { name: "Neuer Marker" }).getByLabel("Name", { exact: true })).toHaveValue("Marker 2");
});

test("Abbrechen im Anlegen-Dialog verwirft das Objekt", async ({ page }) => {
  await tool(page, "Marker").click();
  await clickMap(page, 0, 0);
  await page.getByRole("dialog", { name: "Neuer Marker" }).getByRole("button", { name: "Abbrechen" }).click();
  expect(await readStore(page, "objects")).toEqual([]);
});

test("Polygon zeichnen (Regression: Werkzeug ließ die Seite abstürzen)", async ({ page }) => {
  await tool(page, "Polygon").click();
  for (const [dx, dy] of [[-100, -80], [100, -80], [60, 90], [-100, -80]] as const) {
    const p = await mapPoint(page, dx, dy);
    await page.mouse.move(p.x, p.y);
    await page.mouse.click(p.x, p.y);
  }
  const dialog = page.getByRole("dialog", { name: "Neue Region" });
  await expect(dialog.getByLabel("Name", { exact: true })).toHaveValue("Region");
  await dialog.getByRole("button", { name: "Anlegen" }).click();

  const [region] = await readStore<{ shape: { type: string; points: unknown[] } }>(page, "objects");
  expect(region.shape.type).toBe("polygon");
  expect(region.shape.points).toHaveLength(3);
});

test("Rechteck und Kreis per Klick, Klick; das Rechteck wird ein Polygon", async ({ page }) => {
  for (const name of ["Rechteck", "Kreis"] as const) {
    await tool(page, name).click();
    await expect(page.getByText(/Esc zum Abbrechen/)).toBeVisible();
    await clickMap(page, -60, -40);
    const end = await mapPoint(page, 60, 40);
    await page.mouse.move(end.x, end.y, { steps: 5 });
    await page.mouse.click(end.x, end.y);
    await page.getByRole("dialog", { name: "Neue Region" }).getByRole("button", { name: "Anlegen" }).click();
  }
  const shapes = (await readStore<{ shape: { type: string } }>(page, "objects")).map((o) => o.shape.type);
  expect(shapes.sort()).toEqual(["circle", "polygon"]);
  await expect(treeObject(page, "Region 2")).toBeVisible();
});

test("Esc bricht das Zeichnen ab", async ({ page }) => {
  await tool(page, "Marker").click();
  await page.keyboard.press("Escape");
  await clickMap(page, 0, 0);
  await expect(page.getByRole("dialog")).toBeHidden();
});
