import type { Page } from "@playwright/test";
import { expect, test } from "./test";
import { addMarker, clickMap, closePanel, createMap, editObject, panel, readStore, sidebar } from "./helpers";

const presentation = (page: Page) => page.getByRole("toolbar", { name: "Präsentation" });
const presentationButton = (page: Page, name: string) => presentation(page).getByRole("button", { name, exact: true });
const markersIn = (page: Page) => page.locator(".leaflet-marker-pane .map-marker-icon");

/** Öffnet die Spieleransicht über die Präsentationsleiste. */
async function openPlayerView(page: Page) {
  const popup = page.waitForEvent("popup");
  await presentationButton(page, "Spieleransicht öffnen").click();
  const player = await popup;
  await expect(player.getByRole("main", { name: "Spieleransicht" })).toBeVisible();
  expect(player.url()).toMatch(/#\/spieler$/); // Hash-Router (ADR 0014)
  return player;
}

test("Spieleransicht: öffnen, zeigen, abdunkeln; der Spielleiter sieht den Status", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await expect(presentation(page)).toContainText("Keine Spieleransicht offen");

  const player = await openPlayerView(page);
  await expect(player.getByLabel("Abgedunkelt")).toBeVisible();
  await expect(presentation(page)).toContainText("Spieler sehen: dunkel");
  await expect(player.getByRole("dialog")).toHaveCount(0); // kein Willkommens-Dialog
  await expect(player.getByRole("button", { name: "Vollbild" })).toBeAttached();
  await expect(player.getByRole("button", { name: "Vollbild" })).toHaveText(""); // nur Symbol

  // Ein zweiter Klick öffnet kein weiteres Fenster.
  await presentationButton(page, "Spieleransicht öffnen").click();
  expect(page.context().pages()).toHaveLength(2);

  await presentationButton(page, "Hierhin springen").click();
  await expect(player.locator(".leaflet-image-layer")).toBeVisible();
  await expect(player.locator(".leaflet-control-zoom")).toHaveCount(0);
  await expect(presentation(page)).toContainText("Spieler sehen: Westmark");

  await presentationButton(page, "Abdunkeln").click();
  await expect(player.getByLabel("Abgedunkelt")).toBeVisible();
  await expect(presentation(page)).toContainText("Spieler sehen: dunkel");

  // „Freigeben“ holt das zuletzt Gezeigte zurück.
  await expect(presentationButton(page, "Abdunkeln")).toHaveCount(0);
  await presentationButton(page, "Freigeben").click();
  await expect(player.locator(".leaflet-image-layer")).toBeVisible();
  await expect(presentation(page)).toContainText("Spieler sehen: Westmark");
  await presentationButton(page, "Abdunkeln").click();
  await expect(player.getByLabel("Abgedunkelt")).toBeVisible();

  await player.close();
  await expect(presentation(page)).toContainText("Keine Spieleransicht offen");
});

test("Kartenwechsel beim Spielleiter ändert die Spieleransicht erst mit „Hierhin springen“", async ({ page }) => {
  await createMap(page, { name: "Ostreich" });
  await createMap(page, { name: "Westmark" });
  const player = await openPlayerView(page);
  await presentationButton(page, "Hierhin springen").click();
  await expect(presentation(page)).toContainText("Spieler sehen: Westmark");

  await page.goto("/");
  await page.getByRole("link", { name: /Ostreich/ }).click();
  await expect(sidebar(page).getByRole("heading", { name: "Ostreich" })).toBeVisible();
  await expect(presentation(page)).toContainText("Spieler sehen: Westmark");

  await presentationButton(page, "Hierhin springen").click();
  await expect(presentation(page)).toContainText("Spieler sehen: Ostreich");
  await expect(player.locator(".leaflet-image-layer")).toBeVisible();
});

test("Schalter „für Spieler“: Ebene UND Objekt, alles zeigen und verdecken", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
  await panel(page).getByLabel("Namen auf der Karte anzeigen").check();
  await panel(page).getByRole("button", { name: "Speichern" }).click();
  const player = await openPlayerView(page);
  await presentationButton(page, "Hierhin springen").click();
  await expect(player.locator(".leaflet-image-layer")).toBeVisible();

  // Neu angelegt: für Spieler verborgen, beim Spielleiter blass.
  await expect(markersIn(player)).toHaveCount(0);
  await expect(page.locator(".map-marker-icon.hidden-from-players")).toHaveCount(1);

  // Objekt allein reicht nicht, die Ebene muss auch freigegeben sein.
  await sidebar(page).getByRole("button", { name: "„Rabenfels“ für Spieler zeigen" }).click();
  await expect(markersIn(player)).toHaveCount(0);
  await sidebar(page).getByRole("button", { name: "Ebene „Ebene 1“ für Spieler zeigen" }).click();
  await expect(markersIn(player)).toHaveCount(1);
  await expect(player.locator(".map-label")).toHaveText("Rabenfels");
  await expect(page.locator(".map-marker-icon.hidden-from-players")).toHaveCount(0);
  await expect(panel(page).getByRole("checkbox", { name: "Für Spieler sichtbar" })).toBeChecked();

  await presentationButton(page, "Alles verdecken").click();
  await expect(markersIn(player)).toHaveCount(0);
  await expect(panel(page).getByRole("checkbox", { name: "Für Spieler sichtbar" })).not.toBeChecked();

  await presentationButton(page, "Alles zeigen").click();
  await page.getByRole("alertdialog", { name: "Alles für Spieler zeigen?" }).getByRole("button", { name: "Alles zeigen" }).click();
  await expect(markersIn(player)).toHaveCount(1);

  // Der Schalter im Panel wirkt ohne „Bearbeiten“.
  // Der Haken folgt der Datenbank, daher klicken statt uncheck().
  await panel(page).getByRole("checkbox", { name: "Für Spieler sichtbar" }).click();
  await expect(panel(page).getByRole("checkbox", { name: "Für Spieler sichtbar" })).not.toBeChecked();
  await expect(markersIn(player)).toHaveCount(0);
});

test("Gruppenposition setzen und entfernen; gesperrt während einer Bearbeitung", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  const player = await openPlayerView(page);
  await presentationButton(page, "Hierhin springen").click();

  await presentationButton(page, "Gruppe versetzen").click();
  await clickMap(page, 50, 30);
  await expect(page.locator(".party-marker")).toHaveCount(1);
  await expect(player.locator(".party-marker")).toHaveCount(1);
  expect((await readStore<{ partyPosition?: { x: number } }>(page, "maps"))[0].partyPosition).toBeDefined();

  await presentationButton(page, "Gruppe entfernen").click();
  await expect(player.locator(".party-marker")).toHaveCount(0);
  expect((await readStore<{ partyPosition?: unknown }>(page, "maps"))[0].partyPosition).toBeUndefined();

  await addMarker(page, { name: "Rabenfels" });
  await closePanel(page);
  await editObject(page, "Rabenfels");
  await expect(presentationButton(page, "Gruppe versetzen")).toBeDisabled();
  await expect(presentationButton(page, "Abdunkeln")).toBeEnabled();
});
