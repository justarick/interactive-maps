import fs from "node:fs";
import { expect, test } from "./test";
import { addMarker, closePanel, createMap, IMAGE_SQUARE, panel, readStore, save, sidebar } from "./helpers";

test("Leere Übersicht erklärt, warum keine Karten da sein könnten", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Keine Karten gefunden.")).toBeVisible();
  await expect(page.getByText("localhost:4712")).toBeVisible();
});

test("Karte umbenennen und Bild austauschen, Warnung bei anderem Seitenverhältnis", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await sidebar(page).getByRole("button", { name: "Karte bearbeiten" }).click();
  const dialog = page.getByRole("dialog", { name: "Karte bearbeiten" });
  await dialog.getByLabel("Name", { exact: true }).fill("Westmark 2");
  await dialog.getByLabel("Welt").fill("Aventurien");
  await dialog.getByLabel("Bild austauschen").setInputFiles(IMAGE_SQUARE);
  await expect(dialog).toContainText("Seitenverhältnis weicht ab");
  await dialog.getByRole("button", { name: "Speichern" }).click();

  await expect(sidebar(page).getByRole("heading", { name: "Westmark 2" })).toBeVisible();
  const [map] = await readStore<{ width: number; world: string }>(page, "maps");
  expect(map).toMatchObject({ width: 900, world: "Aventurien" });
  expect(await readStore(page, "images")).toHaveLength(2);
});

test("Marker mit verlinkter Karte öffnet diese Karte", async ({ page }) => {
  await createMap(page, { name: "Rabenfels innen" });
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await panel(page).getByLabel("Verlinkte Karte").selectOption({ label: "Rabenfels innen" });
  await save(page);

  await panel(page).getByRole("link", { name: /Karte öffnen: Rabenfels innen/ }).click();
  await expect(sidebar(page).getByRole("heading", { name: "Rabenfels innen" })).toBeVisible();
});

test("Karte löschen nennt Marker anderer Karten, die sie als verlinkte Karte haben", async ({ page }) => {
  await createMap(page, { name: "Ostreich" });
  await addMarker(page, { name: "Grenzposten" });
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await panel(page).getByLabel("Verlinkte Karte").selectOption({ label: "Ostreich" });
  await save(page);
  await closePanel(page);

  await page.goto("/");
  await page.getByRole("link", { name: /Ostreich/ }).click();
  await sidebar(page).getByRole("button", { name: "Karte bearbeiten" }).click();
  await page.getByRole("dialog", { name: "Karte bearbeiten" }).getByRole("button", { name: "Karte löschen" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Karte löschen" });
  await expect(confirm).toContainText("1 Marker verweist");
  await expect(confirm).not.toContainText("Notiz");
  await confirm.getByRole("button", { name: "Löschen" }).click();

  await expect(page).toHaveURL(/\/(#\/)?$/); // Startseite, mit oder ohne „#/“
  await expect(page.locator(".map-grid > *")).toHaveCount(1);
  expect((await readStore<{ name: string }>(page, "objects")).map((o) => o.name)).toEqual(["Rabenfels"]);
});

test("Übersicht zeigt die App-Version im Footer ganz unten", async ({ page }) => {
  const { version } = JSON.parse(fs.readFileSync("package.json", "utf8")) as { version: string };
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText(`Interactive Maps ${version}`);
  await expect(footer.getByRole("link", { name: "Handbuch" })).toBeVisible();

  // Wenig Inhalt: Footer schließt mit dem unteren Fensterrand ab.
  const viewport = page.viewportSize()!;
  const box = (await footer.boundingBox())!;
  expect(box.y + box.height).toBeGreaterThan(viewport.height - 40);

  // Viel Inhalt: Footer steht unter dem Inhalt, nicht mittendrin.
  await page.setViewportSize({ width: viewport.width, height: 300 });
  const hint = (await page.locator(".empty-hint").boundingBox())!;
  const low = (await footer.boundingBox())!;
  expect(low.y).toBeGreaterThan(hint.y + hint.height);
});
