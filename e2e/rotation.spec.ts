import type { Page } from "@playwright/test";
import { expect, test } from "./test";
import { addMarker, createMap, editObject, panel, readStore } from "./helpers";

// Karten drehen (Issue #20, ADR 0022).

const presentation = (page: Page) => page.getByRole("toolbar", { name: "Präsentation" });
const rotateLeft = (page: Page) => presentation(page).getByRole("button", { name: "Nach links drehen" });
const rotateRight = (page: Page) => presentation(page).getByRole("button", { name: "Nach rechts drehen" });
const imageLayer = (page: Page) => page.locator(".leaflet-image-layer");
const markerIcon = (page: Page) => page.locator(".leaflet-marker-pane .map-marker-icon");

type Point = { x: number; y: number };
type StoredMap = { rotation: number };
type StoredMarker = { position: Point };

/** Normierter Punkt des Originalbilds → normierter Punkt im angezeigten Bild (wie src/domain/rotation.ts). */
function rotated(p: Point, rotation: number): Point {
  switch (rotation) {
    case 90:
      return { x: 1 - p.y, y: p.x };
    case 180:
      return { x: 1 - p.x, y: 1 - p.y };
    case 270:
      return { x: p.y, y: 1 - p.x };
    default:
      return p;
  }
}

/**
 * Abstand des Marker-Symbols von der Stelle, an der sein Punkt im angezeigten Bild liegt. Bleibt er
 * beim Drehen gleich, sitzt der Marker an derselben Bildstelle und das Symbol steht aufrecht.
 */
async function markerOffset(page: Page, position: Point, rotation: number): Promise<Point> {
  const image = (await imageLayer(page).boundingBox())!;
  const icon = (await markerIcon(page).boundingBox())!;
  const q = rotated(position, rotation);
  return {
    x: icon.x + icon.width / 2 - (image.x + q.x * image.width),
    y: icon.y + icon.height / 2 - (image.y + q.y * image.height),
  };
}

/** Wartet, bis der Marker bei dieser Drehung an derselben Bildstelle sitzt wie vorher. */
async function expectMarkerAt(page: Page, position: Point, rotation: number, expected: Point) {
  await expect(async () => {
    const offset = await markerOffset(page, position, rotation);
    expect(Math.abs(offset.x - expected.x)).toBeLessThan(2);
    expect(Math.abs(offset.y - expected.y)).toBeLessThan(2);
  }).toPass();
}

async function expectPortrait(page: Page, portrait: boolean) {
  await expect(async () => {
    const box = (await imageLayer(page).boundingBox())!;
    expect(box.height > box.width).toBe(portrait);
  }).toPass();
}

test("Karte drehen: Marker bleiben an ihrer Bildstelle, die Drehung bleibt gespeichert", async ({ page }) => {
  await createMap(page, { name: "Westmark" }); // 1600 × 1000, quer
  await addMarker(page, { dx: 120, dy: -60, name: "Hafen" });
  const [{ position }] = await readStore<StoredMarker>(page, "objects");
  const before = await markerOffset(page, position, 0);
  await expectPortrait(page, false);

  await rotateRight(page).click();
  await expect.poll(async () => (await readStore<StoredMap>(page, "maps"))[0].rotation).toBe(90);
  await expectPortrait(page, true);
  // Gespeicherte Position unverändert, auf dem Bildschirm an derselben Bildstelle.
  expect((await readStore<StoredMarker>(page, "objects"))[0].position).toEqual(position);
  await expectMarkerAt(page, position, 90, before);

  await page.reload();
  await expect(imageLayer(page)).toBeVisible();
  await expectPortrait(page, true);

  await rotateLeft(page).click();
  await rotateLeft(page).click();
  await expect.poll(async () => (await readStore<StoredMap>(page, "maps"))[0].rotation).toBe(270);
  await expectMarkerAt(page, position, 270, before);
  await expectPortrait(page, true);

  // Die Übersicht zeigt das Vorschaubild gedreht.
  await page.goto("/");
  await expect(page.locator(".map-tile-picture")).toHaveAttribute("data-rotation", "270");
});

test("Drehen ist gesperrt, solange ein Objekt bearbeitet wird oder ein Zeichenwerkzeug aktiv ist", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Hafen" });

  await editObject(page, "Hafen");
  await expect(rotateRight(page)).toBeDisabled();
  await expect(rotateLeft(page)).toBeDisabled();
  await panel(page).getByRole("button", { name: "Abbrechen" }).click();
  await expect(rotateRight(page)).toBeEnabled();

  await page.getByRole("toolbar", { name: "Objektleiste" }).getByRole("button", { name: "Polygon" }).click();
  await expect(rotateRight(page)).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(rotateRight(page)).toBeEnabled();
});

test("Eine offene Spieleransicht dreht sofort mit", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  const popup = page.waitForEvent("popup");
  await presentation(page).getByRole("button", { name: "Spieleransicht öffnen" }).click();
  const player = await popup;
  await presentation(page).getByRole("button", { name: "Hierhin springen" }).click();
  await expect(imageLayer(player)).toBeVisible();
  await expectPortrait(player, false);

  await rotateRight(page).click();

  await expectPortrait(player, true);
});
