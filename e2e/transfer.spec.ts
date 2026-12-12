import fs from "node:fs";
import JSZip from "jszip";
import type { Page } from "@playwright/test";
import { expect, test } from "./test";
import { addMarker, createMap, editObject, fillDescription, readStore, save, sidebar } from "./helpers";

/** Klickt „Daten exportieren“ und speichert die ZIP im Ausgabeordner des Tests. */
async function exportData(page: Page, saveTo: (name: string) => string) {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Daten exportieren" }).click();
  const file = saveTo((await download).suggestedFilename());
  await (await download).saveAs(file);
  return file;
}

async function chooseImportFile(page: Page, button: ReturnType<Page["getByRole"]>, file: string) {
  const chooser = page.waitForEvent("filechooser");
  await button.click();
  await (await chooser).setFiles(file);
}

test("Export enthält alle Karten; Import in einen leeren Browser über den Willkommens-Dialog", async ({ page, browser }, testInfo) => {
  await createMap(page, { name: "Ostreich" });
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  await addMarker(page, { dx: 100, name: "Hafen" });
  await editObject(page, "Rabenfels");
  await fillDescription(page, "Burg\nNahe dem Hafen");
  await save(page);

  // Export aus der Kartenansicht enthält trotzdem alle Karten.
  const file = await exportData(page, (name) => testInfo.outputPath(name));
  expect(file).toMatch(/interactive-maps-export-\d{4}-\d{2}-\d{2}-\d{4}\.zip$/);
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  expect(JSON.parse(await zip.file("manifest.json")!.async("string")).maps).toHaveLength(2);

  // Neuer Browser ohne Daten: Willkommens-Dialog → Importieren importiert ohne Rückfrage.
  const fresh = await (await browser.newContext()).newPage();
  await fresh.goto("/");
  const welcome = fresh.getByRole("dialog", { name: "Willkommen bei Interactive Maps" });
  await expect(welcome).toContainText("Keine Daten vorhanden");
  await chooseImportFile(fresh, welcome.getByRole("button", { name: "Importieren" }), file);
  await expect(fresh.getByRole("dialog", { name: "Import abgeschlossen" })).toContainText("2 Karten importiert.");
  await fresh.getByRole("button", { name: "Schließen" }).click();
  await expect(fresh.getByRole("status")).toContainText("✓ Exportiert");

  const descriptions = async (p: Page) =>
    (await readStore<{ id: string; description: string }>(p, "objects"))
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((o) => [o.id, o.description]);
  expect(await descriptions(fresh)).toEqual(await descriptions(page));
  expect((await descriptions(fresh)).map(([, d]) => d)).toContain("Burg\nNahe dem Hafen");
});

test("Kartenansicht hat keinen Export einzelner Karten mehr", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await expect(sidebar(page).getByRole("button", { name: "Daten exportieren" })).toBeVisible();
  await expect(sidebar(page).getByRole("button", { name: "Exportieren", exact: true })).toHaveCount(0);
});

test("Import mit vorhandenen Daten fragt nach und ersetzt dann alles", async ({ page }, testInfo) => {
  await createMap(page, { name: "Burg Rabenfels" });
  await createMap(page, { name: "Westmark" });
  const exported = await exportData(page, (name) => testInfo.outputPath(name));
  await createMap(page, { name: "Lokale Karte" });
  await page.goto("/");

  // Abbrechen lässt alles unverändert.
  await chooseImportFile(page, page.getByRole("button", { name: "Importieren" }).first(), exported);
  let confirm = page.getByRole("alertdialog", { name: "Alle Daten ersetzen?" });
  await expect(confirm).toContainText("Alle vorhandenen Daten werden durch den Export vom");
  await expect(confirm).toContainText("Inhalt: 2 Karten");
  await confirm.getByRole("button", { name: "Abbrechen" }).click();
  expect((await readStore<{ name: string }>(page, "maps")).map((m) => m.name)).toContain("Lokale Karte");

  // Bestätigen ersetzt alles.
  await chooseImportFile(page, page.getByRole("button", { name: "Importieren" }).first(), exported);
  confirm = page.getByRole("alertdialog", { name: "Alle Daten ersetzen?" });
  await confirm.getByRole("button", { name: "Importieren" }).click();
  await expect(page.getByRole("dialog", { name: "Import abgeschlossen" })).toContainText("2 Karten importiert.");
  expect((await readStore<{ name: string }>(page, "maps")).map((m) => m.name).sort()).toEqual(["Burg Rabenfels", "Westmark"]);
});

test("Ungültige Datei zeigt eine verständliche Fehlermeldung", async ({ page }, testInfo) => {
  const file = testInfo.outputPath("kaputt.zip");
  fs.writeFileSync(file, "kein zip");
  await page.goto("/");
  await chooseImportFile(page, page.getByRole("button", { name: "Importieren" }).first(), file);
  await expect(page.locator(".error")).toContainText("keine gültige ZIP");
});

test("Export und Import sperren die App mit einem Overlay samt Fortschritt", async ({ page }, testInfo) => {
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  await page.goto("/");
  const root = page.locator("#root");

  // Export
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Daten exportieren" }).click();
  const exporting = page.getByRole("dialog", { name: "Daten werden exportiert" });
  await expect(exporting).toBeVisible();
  await expect(exporting.getByRole("progressbar", { name: "Fortschritt" })).toBeVisible();
  await expect(root).toHaveAttribute("inert", "");
  const file = testInfo.outputPath((await download).suggestedFilename());
  await (await download).saveAs(file);
  await expect(exporting).toBeHidden();
  await expect(root).not.toHaveAttribute("inert");

  // Import (mit Rückfrage): Overlay beim Lesen und beim Speichern
  await chooseImportFile(page, page.getByRole("button", { name: "Importieren" }).first(), file);
  const importing = page.getByRole("dialog", { name: "Daten werden importiert" });
  await expect(importing).toBeVisible();
  await expect(root).toHaveAttribute("inert", "");
  await page.getByRole("alertdialog", { name: "Alle Daten ersetzen?" }).getByRole("button", { name: "Importieren" }).click();
  await expect(importing).toBeVisible();
  await expect(importing).toContainText("%");
  await expect(page.getByRole("dialog", { name: "Import abgeschlossen" })).toBeVisible();
  await expect(importing).toBeHidden();
  await expect(root).not.toHaveAttribute("inert");
});

test("In der Übersicht stehen die Hinweise zum Export unter dem Button", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await page.goto("/");
  const button = (await page.getByRole("button", { name: "Daten exportieren" }).boundingBox())!;
  const status = (await page.getByRole("status").boundingBox())!;
  expect(status.y).toBeGreaterThanOrEqual(button.y + button.height);
  expect(status.x + status.width / 2).toBeCloseTo(button.x + button.width / 2, -1);
});

test("Import eines älteren Exports warnt: neuere Arbeit auf diesem Gerät ginge verloren", async ({ page }, testInfo) => {
  await createMap(page, { name: "Westmark" });
  const older = await exportData(page, (name) => testInfo.outputPath(name));
  await createMap(page, { name: "Ostreich" }); // Änderung nach dem Export
  await page.goto("/");

  await chooseImportFile(page, page.getByRole("button", { name: "Importieren" }).first(), older);
  const confirm = page.getByRole("alertdialog", { name: "Alle Daten ersetzen?" });
  await expect(confirm.locator(".error")).toContainText("ist älter als der Stand auf diesem Gerät");
  await expect(confirm.locator(".error")).toContainText("Neuere Arbeit geht verloren.");
  await confirm.getByRole("button", { name: "Trotzdem importieren" }).click();
  await expect(page.getByRole("dialog", { name: "Import abgeschlossen" })).toContainText("1 Karte importiert.");
});
