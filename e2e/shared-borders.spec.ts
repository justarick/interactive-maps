import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./test";
import { addRectangle, createMap, editObject, panel, readStore, save } from "./helpers";

// Gemeinsame Grenzen von Regionen (Issue #12).

type Pt = { x: number; y: number };
type Region = { name: string; shape: { type: string; points: Pt[] } };

const snapSwitch = (page: Page) =>
  page.getByRole("toolbar", { name: "Objektleiste" }).getByRole("button", { name: "Einrasten" });

const regions = async (page: Page) => {
  const all = await readStore<Region>(page, "objects");
  return Object.fromEntries(all.map((a) => [a.name, a.shape.points])) as Record<string, Pt[]>;
};
const same = (a: Pt, b: Pt) => a.x === b.x && a.y === b.y;
const shared = (a: Pt[], b: Pt[]) => a.filter((p) => b.some((q) => same(p, q)));

/** West links, Ost rechts daneben; Ost beginnt 3 px neben der oberen rechten Ecke von West. */
async function drawNeighbors(page: Page) {
  await addRectangle(page, { from: [-160, -60], to: [0, 60], name: "West" });
  await addRectangle(page, { from: [3, -57], to: [160, 60], name: "Ost" });
}

/** Mitte eines Elements, sobald es ruhig steht (nach „Bearbeiten“ fliegt die Karte noch zum Objekt). */
const center = async (l: Locator) => {
  let last = "";
  await expect
    .poll(
      async () => {
        const now = JSON.stringify(await l.boundingBox());
        const settled = now === last;
        last = now;
        return settled;
      },
      { intervals: [150] },
    )
    .toBe(true);
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const sharedVertex = (page: Page) => page.locator(".marker-icon.shared-vertex").first();

/** Zieht einen Eckpunkt (Geoman) um `by` Pixel. */
async function dragVertex(page: Page, vertex: Locator, by: [number, number]) {
  const start = await center(vertex);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + by[0], start.y + by[1], { steps: 10 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await createMap(page, { name: "Westmark" });
});

test("Rechtecke werden als Polygon gespeichert und rasten an Ecken des Nachbarn ein", async ({ page }) => {
  await drawNeighbors(page);

  const { West, Ost } = await regions(page);
  expect((await readStore<Region>(page, "objects")).map((a) => a.shape.type)).toEqual(["polygon", "polygon"]);
  expect(shared(West, Ost).length).toBeGreaterThanOrEqual(1);
});

test("Ohne Einrasten bleiben die Ecken getrennt; die Wahl merkt sich der Browser", async ({ page }) => {
  await expect(snapSwitch(page)).toHaveAttribute("aria-pressed", "true");
  await snapSwitch(page).click();
  await expect(snapSwitch(page)).toHaveAttribute("aria-pressed", "false");
  await expect(snapSwitch(page)).toHaveAttribute("title", "Einrasten aus");

  await drawNeighbors(page);
  const { West, Ost } = await regions(page);
  expect(shared(West, Ost)).toEqual([]);

  await page.reload();
  await expect(snapSwitch(page)).toHaveAttribute("aria-pressed", "false");
});

test("Gemeinsame Ecke ziehen: der Nachbar wandert mit, Speichern speichert beide", async ({ page }) => {
  await drawNeighbors(page);
  const before = await regions(page);

  await editObject(page, "West");
  await expect(page.locator(".marker-icon.shared-vertex").first()).toBeVisible();
  await dragVertex(page, sharedVertex(page), [30, -25]);
  await save(page);

  const after = await regions(page);
  expect(after.West).not.toEqual(before.West);
  expect(after.Ost).not.toEqual(before.Ost);
  // Genau eine gemeinsame Ecke ist gewandert, in beiden Regionen an dieselbe neue Stelle.
  const moved = shared(after.West, after.Ost).filter((p) => !before.West.some((q) => same(p, q)));
  expect(moved).toHaveLength(1);
  expect(shared(after.West, after.Ost)).toHaveLength(shared(before.West, before.Ost).length);
});

test("Abbrechen setzt auch den mitgezogenen Nachbarn zurück", async ({ page }) => {
  await drawNeighbors(page);
  const before = await regions(page);

  await editObject(page, "West");
  await dragVertex(page, sharedVertex(page), [30, -25]);
  await panel(page).getByRole("button", { name: "Abbrechen" }).click();
  await page.getByRole("alertdialog", { name: "Änderungen verwerfen?" }).getByRole("button", { name: "Verwerfen" }).click();

  expect(await regions(page)).toEqual(before);
  // Auch die Karte zeigt wieder den gespeicherten Stand: Ost teilt beide Ecken mit West.
  await editObject(page, "Ost");
  await expect(page.locator(".marker-icon.shared-vertex")).toHaveCount(shared(before.West, before.Ost).length);
});

test("Mit Einrasten aus löst sich eine gezogene gemeinsame Ecke", async ({ page }) => {
  await drawNeighbors(page);
  const before = await regions(page);

  await editObject(page, "West");
  await snapSwitch(page).click();
  await dragVertex(page, sharedVertex(page), [30, -25]);
  await save(page);

  const after = await regions(page);
  expect(after.Ost).toEqual(before.Ost);
  expect(shared(after.West, after.Ost).length).toBe(shared(before.West, before.Ost).length - 1);
});

test("Ein neuer Punkt auf der gemeinsamen Kante entsteht auch beim Nachbarn", async ({ page }) => {
  await drawNeighbors(page);
  const before = await regions(page);
  test.skip(shared(before.West, before.Ost).length < 2, "Die Kante ist nur geteilt, wenn beide Ecken gemeinsam sind.");

  await editObject(page, "West");
  // Den Mittelpunkt der gemeinsamen Kante ziehen: der Mittel-Marker zwischen den gemeinsamen Ecken.
  const corners = page.locator(".marker-icon.shared-vertex");
  await expect(corners).toHaveCount(2);
  const [a, b] = [await center(corners.nth(0)), await center(corners.nth(1))];
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  await page.mouse.move(mid.x, mid.y);
  await page.mouse.down();
  await page.mouse.move(mid.x + 25, mid.y, { steps: 10 });
  await page.mouse.up();
  await save(page);

  const after = await regions(page);
  expect(after.West).toHaveLength(before.West.length + 1);
  expect(after.Ost).toHaveLength(before.Ost.length + 1);
  expect(shared(after.West, after.Ost)).toHaveLength(3);
});

test("Eine gemeinsame Ecke löschen entfernt sie auch beim Nachbarn", async ({ page }) => {
  await drawNeighbors(page);
  const before = await regions(page);

  await editObject(page, "West");
  const corner = sharedVertex(page);
  await center(corner);
  await corner.click({ button: "right" });
  await save(page);

  const after = await regions(page);
  expect(after.West).toHaveLength(before.West.length - 1);
  expect(after.Ost).toHaveLength(before.Ost.length - 1);
  expect(shared(after.West, after.Ost)).toHaveLength(shared(before.West, before.Ost).length - 1);
});

test("Fällt ein Nachbar unter drei Ecken, wird er beim Speichern gelöscht", async ({ page }) => {
  await addRectangle(page, { from: [-160, -60], to: [0, 60], name: "West" });
  // Dreieck, dessen linke Ecken an den rechten Ecken von West einrasten.
  await page.getByRole("toolbar", { name: "Objektleiste" }).getByRole("button", { name: "Polygon" }).click();
  for (const [dx, dy] of [[3, -57], [120, 0], [3, 57], [3, -57]] as const) {
    const box = (await page.locator(".map-canvas").boundingBox())!;
    const x = box.x + box.width / 2 + dx;
    const y = box.y + box.height / 2 + dy;
    await page.mouse.move(x, y, { steps: 3 });
    await page.mouse.click(x, y);
  }
  const dialog = page.getByRole("dialog", { name: "Neue Region" });
  await dialog.getByLabel("Name", { exact: true }).fill("Spitze");
  await dialog.getByRole("button", { name: "Anlegen" }).click();
  const before = await regions(page);
  expect(shared(before.West, before.Spitze)).toHaveLength(2);

  await editObject(page, "West");
  const corner = sharedVertex(page);
  await center(corner);
  await corner.click({ button: "right" });
  await save(page);

  expect(Object.keys(await regions(page))).toEqual(["West"]);
});
