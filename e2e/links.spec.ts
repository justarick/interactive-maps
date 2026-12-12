import { expect, test } from "@playwright/test";
import { addMarker, createMap, editObject, panel, save, sidebar, treeObject, typeNote } from "./helpers";

test("Notiz-Links: Autovervollständigung, Umbenennen, Rückverweise, toter Link", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { dx: -100, name: "Rabenfels" });
  await addMarker(page, { dx: 100, name: "Hafen" });

  await editObject(page, "Rabenfels");
  await typeNote(page, ["Weg zum ", { link: "Haf" }, " im Osten."]);
  await save(page);
  const link = panel(page).getByRole("link", { name: "Hafen" });
  await expect(link).toBeVisible();

  // Link öffnet das Ziel, Ziel zeigt den Rückverweis
  await link.click();
  await expect(panel(page).getByRole("heading", { name: "Hafen" })).toBeVisible();
  await expect(panel(page).getByRole("region").or(panel(page).locator(".backlinks"))).toContainText("Rabenfels");

  // Umbenennen: der Link zeigt den neuen Namen
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await panel(page).getByLabel("Name", { exact: true }).fill("Hafen von Ost");
  await save(page);
  await treeObject(page, "Rabenfels").click();
  await expect(panel(page).getByRole("link", { name: "Hafen von Ost" })).toBeVisible();

  // Löschen: der Link bleibt als toter Link mit dem zuletzt gespeicherten Namen stehen.
  // Der Rückfall-Name wird beim Speichern der verlinkenden Notiz aktualisiert (ADR 0005).
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await save(page);
  await treeObject(page, "Hafen von Ost").click();
  await panel(page).getByRole("button", { name: "Löschen" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Löschen" }).click();
  await treeObject(page, "Rabenfels").click();
  await expect(panel(page).locator(".object-link.dead")).toHaveText("Hafen von Ost");
});

test("Link auf andere Karte wechselt die Karte (Regression: Absturz beim Öffnen mit ?obj=)", async ({ page }) => {
  await createMap(page, { name: "Ostreich" });
  await addMarker(page, { name: "Grenzposten" });
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });

  await editObject(page, "Rabenfels");
  await typeNote(page, ["Boten aus ", { link: "Grenz" }]);
  await save(page);
  await panel(page).getByRole("link", { name: "Grenzposten" }).click();

  await expect(sidebar(page).getByRole("heading", { name: "Ostreich" })).toBeVisible();
  await expect(panel(page).getByRole("heading", { name: "Grenzposten" })).toBeVisible();
  await expect(page).toHaveURL(/\?obj=/);

  // Direktaufruf der URL (neuer Tab, Lesezeichen)
  await page.reload();
  await expect(panel(page).getByRole("heading", { name: "Grenzposten" })).toBeVisible();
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
