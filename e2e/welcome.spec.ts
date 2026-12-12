import type { Page } from "@playwright/test";
import { expect, test } from "./test";
import { createMap } from "./helpers";

test.use({ greeted: false });

const welcome = (page: Page) => page.getByRole("dialog", { name: "Willkommen bei Interactive Maps" });
/** Länger als die Wartezeit auf Antworten anderer Tabs (250 ms). */
const settle = (page: Page) => page.waitForTimeout(600);

test("Erscheint beim Start, nicht nach dem Neuladen", async ({ page }) => {
  await page.goto("/");
  await expect(welcome(page)).toContainText("Deine Daten liegen nur in diesem Browser.");
  await expect(welcome(page)).toContainText("sind auch deine Inhalte weg");
  await expect(welcome(page)).toContainText("Keine Daten vorhanden. Neu hier oder Daten verloren?");
  await welcome(page).getByRole("button", { name: "Loslegen" }).click();
  await expect(welcome(page)).toBeHidden();

  await page.reload();
  await settle(page);
  await expect(welcome(page)).toBeHidden();
});

test("Erscheint nicht in einem weiteren Tab, aber wieder, wenn alle Tabs geschlossen waren", async ({ context, page }) => {
  await page.goto("/");
  await welcome(page).getByRole("button", { name: "Loslegen" }).click();

  const second = await context.newPage();
  await second.goto("/");
  await settle(second);
  await expect(welcome(second)).toBeHidden();

  await page.close();
  await second.close();
  const third = await context.newPage();
  await third.goto("/");
  await expect(welcome(third)).toBeVisible();
});

test("Zeigt den Exportstand", async ({ context, page }) => {
  await page.goto("/");
  await welcome(page).getByRole("button", { name: "Loslegen" }).click();
  await createMap(page, { name: "Westmark" });
  await page.close({ runBeforeUnload: false });

  let next = await context.newPage();
  await next.goto("/");
  await expect(welcome(next)).toContainText("⚠ Noch nie exportiert");
  await welcome(next).getByRole("button", { name: "Loslegen" }).click();
  const download = next.waitForEvent("download");
  await next.getByRole("button", { name: "Daten exportieren" }).click();
  await download;
  await expect(next.getByRole("status")).toContainText("Exportiert");
  await next.close();

  next = await context.newPage();
  await next.goto("/");
  await expect(welcome(next)).toContainText("Stand auf diesem Gerät: Export vom");
  await expect(welcome(next)).toContainText("Arbeitest du auf mehreren Geräten? Importiere zuerst deinen neuesten Export.");
});

test("„Mehr im Handbuch“ öffnet das Kapitel Datensicherung, „Zurück zur App“ führt zurück", async ({ page }) => {
  await page.goto("/");
  await welcome(page).getByRole("button", { name: "Mehr im Handbuch" }).click();
  await expect(page).toHaveURL(/#\/handbuch#datensicherung$/);
  await expect(page.getByRole("heading", { name: "Datensicherung", exact: true })).toBeInViewport();
  await page.getByRole("button", { name: "Zurück zur App" }).click();
  await expect(page).toHaveURL(/\/(#\/)?$/); // Startseite, mit oder ohne „#/“
  await expect(page.getByRole("heading", { name: "Karten" })).toBeVisible();
});
