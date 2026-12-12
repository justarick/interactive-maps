import type { Page } from "@playwright/test";
import { expect, test } from "./test";
import { addLayer, addMarker, closePanel, createMap, sidebar } from "./helpers";

async function exportData(page: Page) {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Daten exportieren" }).click();
  await download;
}

const status = (page: Page) => page.getByRole("status");

test("Ohne Daten ist Exportieren nicht möglich", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Daten exportieren" })).toBeDisabled();
  await expect(status(page)).toHaveCount(0);
});

test("Statusanzeige folgt Änderungen und Exporten", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await addLayer(page, "Geheim");
  await expect(status(page)).toHaveText("⚠ Noch nie exportiert");

  await exportData(page);
  await expect(status(page)).toHaveText("✓ Exportiert gerade eben");

  // Inhalt ändern zählt.
  await addMarker(page, { name: "Rabenfels" });
  await expect(status(page)).toHaveText("⚠ Nicht exportierte Änderungen");
  await exportData(page);
  await expect(status(page)).toHaveText("✓ Exportiert gerade eben");

  // Auge zählt.
  await closePanel(page);
  await sidebar(page).getByRole("button", { name: "Ebene „Geheim“ ausblenden" }).click();
  await expect(status(page)).toHaveText("⚠ Nicht exportierte Änderungen");
  await exportData(page);

  // Aktive Ebene und Reihenfolge zählen nicht.
  await sidebar(page).getByText("Geheim", { exact: true }).click();
  await sidebar(page).getByLabel("Ebene „Geheim“ verschieben").dragTo(sidebar(page).getByLabel("Ebene „Ebene 1“ verschieben"));
  await expect(status(page)).toHaveText("✓ Exportiert gerade eben");

  // Auch die Übersicht zeigt den Status.
  await page.goto("/");
  await expect(status(page)).toHaveText("✓ Exportiert gerade eben");
});
