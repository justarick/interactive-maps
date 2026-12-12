import { expect, test } from "./test";
import { createMap } from "./helpers";

test("Warnt beim Schließen, sobald die App Daten enthält", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  const dialog = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const shown = await dialog;
  expect(shown.type()).toBe("beforeunload");
  await shown.accept();
});

test("Warnt nicht, solange die App leer ist", async ({ page }) => {
  await page.goto("/");
  // Interaktion, sonst unterdrückt der Browser die Warnung ohnehin.
  await page.getByRole("button", { name: "Neue Karte" }).first().click();
  await page.getByRole("dialog", { name: "Neue Karte" }).getByRole("button", { name: "Abbrechen" }).click();
  let warned = false;
  page.on("dialog", async (d) => {
    warned = true;
    await d.accept();
  });
  const closed = page.waitForEvent("close");
  await page.close({ runBeforeUnload: true });
  await closed;
  expect(warned).toBe(false);
});
