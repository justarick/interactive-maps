import { expect, test } from "./test";
import { addMarker, createMap, editObject, fillDescription, panel, save, sidebar } from "./helpers";

test.beforeEach(async ({ page }) => {
  await createMap(page, { name: "Ostreich", world: "Myranor" });
  await addMarker(page, { name: "Grenzposten" });
  await createMap(page, { name: "Westmark", world: "Aventurien" });
  await addMarker(page, { name: "Rabenfels" });
  await editObject(page, "Rabenfels");
  await fillDescription(page, "Alte Burg der Korvinen.");
  await save(page);
});

test("Suche in der Karte findet nur Namen von Objekten dieser Karte", async ({ page }) => {
  const search = sidebar(page).getByLabel("Suche in dieser Karte");
  await search.fill("raben");
  await expect(sidebar(page).locator(".search-hit")).toHaveCount(1);
  await expect(sidebar(page).locator(".search-hit mark")).toHaveText("Raben");

  // Die Kurzbeschreibung wird nicht durchsucht.
  await search.fill("korvinen");
  await expect(sidebar(page)).toContainText("Keine Treffer.");

  await search.fill("grenzposten");
  await expect(sidebar(page)).toContainText("Keine Treffer.");
});

test("Übersicht: Suche über alle Karten, Tastatur-Navigation öffnet den Treffer", async ({ page }) => {
  await page.goto("/");
  const search = page.getByLabel("Suche", { exact: true });
  // Schnelles Tippen darf keine Zeichen verlieren (Regression)
  await search.pressSequentially("rabenfels", { delay: 0 });
  await expect(search).toHaveValue("rabenfels");
  await expect(page).toHaveURL(/q=rabenfels/);

  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(sidebar(page).getByRole("heading", { name: "Westmark" })).toBeVisible();
  await expect(panel(page).getByRole("heading", { name: "Rabenfels" })).toBeVisible();
});

test("Übersicht: Welt-Filter schränkt Kacheln und Suche ein", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-grid > *")).toHaveCount(2);
  await page.getByLabel("Welt-Filter").selectOption("Myranor");
  await expect(page.locator(".map-grid > *")).toHaveCount(1);

  await page.getByLabel("Suche", { exact: true }).fill("rabenfels");
  await expect(page.getByText("Keine Treffer.")).toBeVisible();
  await page.getByLabel("Suche", { exact: true }).fill("grenz");
  await expect(page.locator(".search-hit")).toHaveCount(1);
});
