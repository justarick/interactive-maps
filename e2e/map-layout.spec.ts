import type { Page } from "@playwright/test";
import { expect, test } from "./test";
import { addMarker, createMap, mapPoint, panel, sidebar, treeObject } from "./helpers";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const presentation = (page: Page) => page.getByRole("toolbar", { name: "Präsentation" });
const presentationButton = (page: Page, name: string) => presentation(page).getByRole("button", { name, exact: true });

/** Bewegt die Maus auf die Kartenmitte, also weg von allen Leisten. */
async function leaveToMap(page: Page) {
  const p = await mapPoint(page, 0, 40);
  await page.mouse.move(p.x, p.y);
}

test("Seitenleiste: einklappen, beim Hovern aufklappen, Zustand bleibt nach dem Neuladen", async ({ page }) => {
  await createMap(page, { name: "Westmark" });

  await button(page, "Seitenleiste einklappen").click();
  await expect(sidebar(page)).toBeHidden();

  await button(page, "Seitenleiste aufklappen").hover();
  await expect(sidebar(page)).toBeVisible();
  await leaveToMap(page);
  await expect(sidebar(page)).toBeHidden();

  // Fokus in der Leiste hält sie offen.
  await button(page, "Seitenleiste aufklappen").hover();
  await sidebar(page).getByRole("searchbox", { name: "Suche in dieser Karte" }).click();
  await leaveToMap(page);
  await page.waitForTimeout(500);
  await expect(sidebar(page)).toBeVisible();

  await page.reload();
  await expect(page.locator(".leaflet-image-layer")).toBeVisible();
  await expect(sidebar(page)).toBeHidden();
  await button(page, "Seitenleiste aufklappen").click();
  await leaveToMap(page);
  await page.waitForTimeout(500);
  await expect(sidebar(page)).toBeVisible();
});

test("Objekt-Panel: nur mit Auswahl, einklappbar, beim Bearbeiten offen", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await expect(button(page, "Objekt-Panel aufklappen")).toHaveCount(0);
  await addMarker(page, { name: "Rabenfels" });
  await expect(panel(page)).toBeVisible();

  await button(page, "Objekt-Panel einklappen").click();
  await expect(panel(page)).toBeHidden();
  await button(page, "Objekt-Panel aufklappen").hover();
  await expect(panel(page)).toBeVisible();

  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await leaveToMap(page);
  await page.waitForTimeout(500);
  await expect(panel(page)).toBeVisible();
  await expect(button(page, "Objekt-Panel einklappen")).toHaveCount(0);

  await panel(page).getByRole("button", { name: "Abbrechen" }).click();
  await leaveToMap(page);
  await expect(panel(page)).toBeHidden();
});

test("Keine Zoom-Buttons, die Karte liegt unter festgehefteten Leisten", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await expect(page.locator(".leaflet-control-zoom")).toHaveCount(0);
  const canvas = (await page.locator(".map-canvas").boundingBox())!;
  expect(canvas.x).toBe(0);
  expect(canvas.width).toBe(page.viewportSize()!.width);
});

test("Werkzeugleisten lassen sich einklappen; der Zustand bleibt", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await expect(page.getByRole("toolbar", { name: "Objektleiste" })).toBeVisible();

  await button(page, "Objektleiste einklappen").click();
  await button(page, "Präsentationsleiste einklappen").click();
  await expect(page.getByRole("toolbar", { name: "Objektleiste" })).toHaveCount(0);
  await expect(presentation(page)).toHaveCount(0);

  await page.reload();
  await expect(page.locator(".leaflet-image-layer")).toBeVisible();
  await expect(presentation(page)).toHaveCount(0);
  await button(page, "Objektleiste aufklappen").click();
  await button(page, "Präsentationsleiste aufklappen").click();
  await expect(page.getByRole("toolbar", { name: "Objektleiste" })).toBeVisible();
  await expect(presentation(page)).toContainText("Keine Spieleransicht offen");
});

test("Präsentationsleiste: Knöpfe folgen dem Zustand", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await expect(presentationButton(page, "Hierhin springen")).toBeDisabled();
  await expect(presentationButton(page, "Freigeben")).toBeDisabled();
  await expect(presentationButton(page, "Abdunkeln")).toHaveCount(0);

  // Nichts freigegeben → nur „Alles zeigen“; Mischzustand → beide; alles → nur „Alles verdecken“.
  await expect(presentationButton(page, "Alles verdecken")).toHaveCount(0);
  await addMarker(page, { name: "Rabenfels" });
  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ für Spieler zeigen" }).click();
  await expect(presentationButton(page, "Alles verdecken")).toBeVisible();
  await expect(presentationButton(page, "Alles zeigen")).toBeVisible();
  await treeObject(page, "Rabenfels").getByRole("button", { name: "„Rabenfels“ für Spieler zeigen" }).click();
  await expect(presentationButton(page, "Alles zeigen")).toHaveCount(0);

  const popup = page.waitForEvent("popup");
  await presentationButton(page, "Spieleransicht öffnen").click();
  const player = await popup;
  await expect(player.getByLabel("Abgedunkelt")).toBeVisible();
  await expect(presentationButton(page, "Abdunkeln")).toHaveCount(0);
  await expect(presentationButton(page, "Freigeben")).toBeEnabled();
  await expect(presentationButton(page, "Hierhin springen")).toBeEnabled();

  await presentationButton(page, "Hierhin springen").click();
  await expect(player.locator(".leaflet-image-layer")).toBeVisible();
  await expect(presentationButton(page, "Hierhin springen")).toBeDisabled();
  await expect(presentationButton(page, "Abdunkeln")).toBeEnabled();
  await expect(presentationButton(page, "Freigeben")).toHaveCount(0);

  // Der Spielleiter zoomt → wieder frei.
  await leaveToMap(page);
  await page.mouse.wheel(0, -200);
  await expect(presentationButton(page, "Hierhin springen")).toBeEnabled();
  await presentationButton(page, "Hierhin springen").click();
  await expect(presentationButton(page, "Hierhin springen")).toBeDisabled();

  // Die Spieler zoomen selbst → wieder frei.
  const box = (await player.locator(".map-canvas").boundingBox())!;
  await player.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await player.mouse.wheel(0, -200);
  await expect(presentationButton(page, "Hierhin springen")).toBeEnabled();
});

test("„Freigeben“ in einer frischen Spieleransicht zeigt die aktuelle Karte", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  const popup = page.waitForEvent("popup");
  await presentationButton(page, "Spieleransicht öffnen").click();
  const player = await popup;
  await expect(player.getByLabel("Abgedunkelt")).toBeVisible();

  await presentationButton(page, "Freigeben").click();
  await expect(player.locator(".leaflet-image-layer")).toBeVisible();
  await expect(presentation(page)).toContainText("Spieler sehen: Westmark");
});

test("Übersicht und Handbuch: Knöpfe zeigen nur ein Symbol, die Bezeichnung steht im Tooltip", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await page.goto("/");
  for (const name of ["Neue Karte", "Daten exportieren", "Importieren"]) {
    const b = page.getByRole("button", { name, exact: true }).first();
    await expect(b).toHaveText("");
    await expect(b).toHaveAttribute("title", new RegExp(`^${name}`));
  }

  await page.getByRole("contentinfo").getByRole("link", { name: "Handbuch" }).click();
  const back = page.getByRole("button", { name: "Zurück zur App" });
  await expect(back).toHaveText("");
  await expect(back).toHaveAttribute("title", "Zurück zur App");
});

test("Kartenansicht: Knöpfe in Seitenleiste, Ebenenbaum und Panel-Kopf zeigen nur ein Symbol", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  const names = [
    "Karte bearbeiten",
    "Daten exportieren",
    "Ebene hinzufügen",
    "Ebene „Ebene 1“ umbenennen",
    "Ebene „Ebene 1“ löschen",
    "Ebene „Ebene 1“ ausblenden",
    "Ebene „Ebene 1“ zuklappen",
    "Seitenleiste einklappen",
    "Objekt-Panel einklappen",
    "Panel schließen",
  ];
  for (const name of names) {
    const b = page.getByRole("button", { name, exact: true });
    await expect(b).toHaveText("");
    await expect(b).toHaveAttribute("title", /\S/); // Bezeichnung im Tooltip
  }
});
