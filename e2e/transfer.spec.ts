import fs from "node:fs";
import JSZip from "jszip";
import { expect, test, type Page } from "@playwright/test";
import { addMarker, createMap, editObject, EXPORT_V1, readStore, save, typeNote } from "./helpers";

async function importFile(page: Page, file: string) {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Importieren" }).first().click();
  await (await chooser).setFiles(file);
  return page.getByRole("dialog", { name: "Importieren" });
}

test("Export und Re-Import in einen leeren Browser ergeben denselben Inhalt", async ({ page, browser }, testInfo) => {
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  await addMarker(page, { dx: 100, name: "Hafen" });
  await editObject(page, "Rabenfels");
  await typeNote(page, ["# Burg\n\nNahe ", { link: "Haf" }]);
  await save(page);

  await page.goto("/");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Alles exportieren" }).click();
  const file = testInfo.outputPath((await download).suggestedFilename());
  await (await download).saveAs(file);
  expect(file).toMatch(/interactive-maps-alles-\d{4}-\d{2}-\d{2}\.zip$/);

  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const notes = Object.keys(zip.files).filter((f) => f.endsWith(".md"));
  expect(notes).toHaveLength(1);

  const fresh = await (await browser.newContext()).newPage();
  const dialog = await importFile(fresh, file);
  await expect(dialog).toContainText("1 Karte");
  const { version } = JSON.parse(fs.readFileSync("package.json", "utf8")) as { version: string };
  await expect(dialog).toContainText(`(Version ${version})`);
  await dialog.getByRole("button", { name: "Importieren" }).click();
  await expect(fresh.getByRole("dialog", { name: "Import abgeschlossen" })).toContainText("1 neu");

  const sortedNotes = async (p: Page) =>
    (await readStore<{ id: string; note: string }>(p, "objects")).sort((a, b) => a.id.localeCompare(b.id)).map((o) => [o.id, o.note]);
  expect(await sortedNotes(fresh)).toEqual(await sortedNotes(page));
});

test("Import einer vorhandenen Karte: Kopie ist vorausgewählt", async ({ page }) => {
  let dialog = await importFile(page, EXPORT_V1);
  await dialog.getByRole("button", { name: "Importieren" }).click();
  await page.getByRole("dialog", { name: "Import abgeschlossen" }).getByRole("button", { name: "Schließen" }).click();
  const before = (await readStore(page, "maps")).length;

  dialog = await importFile(page, EXPORT_V1);
  await expect(dialog).toContainText("existiert bereits");
  for (const radio of await dialog.getByRole("radio", { name: "Als Kopie anlegen" }).all()) {
    await expect(radio).toBeChecked();
  }
  await dialog.getByRole("button", { name: "Importieren" }).click();
  await expect(page.getByRole("dialog", { name: "Import abgeschlossen" })).toContainText("als Kopie");
  expect((await readStore(page, "maps")).length).toBe(before * 2);
});

test("Ungültige Datei zeigt eine verständliche Fehlermeldung", async ({ page }, testInfo) => {
  const file = testInfo.outputPath("kaputt.zip");
  fs.writeFileSync(file, "kein zip");
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Importieren" }).first().click();
  await (await chooser).setFiles(file);
  await expect(page.locator(".error")).toContainText("keine gültige ZIP");
});
