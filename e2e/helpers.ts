import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, type Locator, type Page } from "@playwright/test";

export const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");
export const IMAGE_WIDE = path.join(FIXTURES, "karte-1600x1000.png");
export const IMAGE_SQUARE = path.join(FIXTURES, "karte-900x900.png");
export const EXPORT_V1 = path.join(FIXTURES, "export-v1.zip");

export const sidebar = (page: Page) => page.getByRole("complementary", { name: "Seitenleiste" });
export const panel = (page: Page) => page.getByRole("complementary", { name: "Objekt-Panel" });
export const noteEditor = (page: Page) => panel(page).locator(".cm-content");
export const tool = (page: Page, name: "Marker" | "Polygon" | "Rechteck" | "Kreis") =>
  page.getByRole("toolbar", { name: "Zeichenwerkzeuge" }).getByRole("button", { name });

/** Objekt-Eintrag im Seitenleisten-Baum (erster Treffer, falls auf mehreren Ebenen). */
export const treeObject = (page: Page, name: string) =>
  sidebar(page).locator(".object-row", { hasText: name }).first();
export const treeLayer = (page: Page, name: string) =>
  sidebar(page).locator(".layer-row", { has: page.getByText(name, { exact: true }) });

/** Legt über die Oberfläche eine Karte an und wartet, bis sie angezeigt wird. */
export async function createMap(
  page: Page,
  { name, world = "", image = IMAGE_WIDE }: { name: string; world?: string; image?: string },
) {
  await page.goto("/");
  await page.getByRole("button", { name: "Neue Karte" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Neue Karte" });
  await dialog.getByLabel("Bild").setInputFiles(image);
  await dialog.getByLabel("Name", { exact: true }).fill(name);
  if (world) await dialog.getByLabel("Welt").fill(world);
  await dialog.getByRole("button", { name: "Anlegen" }).click();
  await expect(page.locator(".leaflet-image-layer")).toBeVisible();
  await expect(sidebar(page).getByRole("heading", { name })).toBeVisible();
}

/** Bildschirmkoordinaten relativ zur Kartenmitte. */
export async function mapPoint(page: Page, dx: number, dy: number) {
  const box = (await page.locator(".map-canvas").boundingBox())!;
  return { x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 + dy };
}

export async function clickMap(page: Page, dx: number, dy: number) {
  const p = await mapPoint(page, dx, dy);
  await page.mouse.click(p.x, p.y);
}

/** Bestätigt den Anlegen-Dialog mit Name und (optional) Ebenen. */
async function confirmCreate(page: Page, kind: "Neuer Marker" | "Neue Area", name?: string, layers?: string[]) {
  const dialog = page.getByRole("dialog", { name: kind });
  if (name) await dialog.getByLabel("Name", { exact: true }).fill(name);
  if (layers) {
    // Erst gewünschte Ebenen anhaken, dann die übrigen abwählen (die letzte bleibt gesperrt).
    for (const layer of layers) await dialog.getByRole("checkbox", { name: layer }).check();
    for (const box of await dialog.getByRole("checkbox").all()) {
      const label = (await box.locator("xpath=..").innerText()).trim();
      if (!layers.includes(label)) await box.uncheck();
    }
  }
  await dialog.getByRole("button", { name: "Anlegen" }).click();
  await expect(dialog).toBeHidden();
}

export async function addMarker(
  page: Page,
  { dx = 0, dy = 0, name, layers }: { dx?: number; dy?: number; name?: string; layers?: string[] } = {},
) {
  await tool(page, "Marker").click();
  await clickMap(page, dx, dy);
  await confirmCreate(page, "Neuer Marker", name, layers);
}

export async function addRectangle(
  page: Page,
  { from = [-80, -60], to = [80, 60], name }: { from?: [number, number]; to?: [number, number]; name?: string } = {},
) {
  await tool(page, "Rechteck").click();
  await clickMap(page, ...from);
  const end = await mapPoint(page, ...to);
  await page.mouse.move(end.x, end.y, { steps: 5 });
  await page.mouse.click(end.x, end.y);
  await confirmCreate(page, "Neue Area", name);
}

/** Öffnet ein Objekt aus der Seitenleiste und startet den Bearbeiten-Modus. */
export async function editObject(page: Page, name: string) {
  await treeObject(page, name).click();
  await panel(page).getByRole("button", { name: "Bearbeiten" }).click();
}

/** Tippt in den Notiz-Editor; `{ link: "Rab" }` wählt per [[-Autovervollständigung ein Objekt. */
export async function typeNote(page: Page, parts: (string | { link: string })[]) {
  const editor = noteEditor(page);
  await editor.scrollIntoViewIfNeeded();
  await editor.click();
  for (const part of parts) {
    if (typeof part === "string") {
      await page.keyboard.type(part);
    } else {
      await page.keyboard.type(`[[${part.link}`);
      const tooltip = page.locator(".cm-tooltip-autocomplete");
      await expect(tooltip.locator('li[aria-selected="true"]')).toContainText(part.link);
      // CodeMirror ignoriert Auswahl-Tasten in den ersten 75 ms nach dem Öffnen (interactionDelay).
      await page.waitForTimeout(100);
      await page.keyboard.press("Enter");
      await expect(tooltip).toBeHidden();
    }
  }
}

export async function save(page: Page) {
  await panel(page).getByRole("button", { name: "Speichern" }).click();
  await expect(panel(page).getByRole("button", { name: "Bearbeiten" })).toBeVisible();
}

export async function closePanel(page: Page) {
  await page.getByRole("button", { name: "Panel schließen" }).click();
  await expect(panel(page)).toBeHidden();
}

/** Liest eine Tabelle direkt aus der IndexedDB der Seite. */
export async function readStore<T = Record<string, unknown>>(page: Page, store: string): Promise<T[]> {
  return page.evaluate(
    (store) =>
      new Promise<T[]>((resolve, reject) => {
        const req = indexedDB.open("interactive-maps");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const all = req.result.transaction(store).objectStore(store).getAll();
          all.onsuccess = () => resolve(all.result as T[]);
        };
      }),
    store,
  );
}

export async function fillReplacing(locator: Locator, text: string) {
  await locator.fill("");
  await locator.fill(text);
}

/** Fügt eine Ebene hinzu (Name „Ebene n“) und benennt sie optional um. */
export async function addLayer(page: Page, name?: string) {
  const before = await sidebar(page).locator(".layer-row").count();
  await sidebar(page).getByRole("button", { name: "Ebene hinzufügen" }).click();
  await expect(sidebar(page).locator(".layer-row")).toHaveCount(before + 1);
  if (name) {
    await sidebar(page).getByRole("button", { name: /umbenennen$/ }).last().click();
    await sidebar(page).getByLabel("Name der Ebene").fill(name);
    await sidebar(page).getByLabel("Name der Ebene").press("Enter");
    await expect(treeLayer(page, name)).toBeVisible();
  }
}
