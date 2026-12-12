import { expect, test } from "./test";
import { addMarker, createMap } from "./helpers";

test("Handbuch aus der Übersicht; „Zurück zur App“ stellt die Suche wieder her, auch nach Sprüngen im Handbuch", async ({ page }) => {
  await createMap(page, { name: "Westmark" });
  await addMarker(page, { name: "Rabenfels" });
  await page.goto("/");
  await page.getByLabel("Suche", { exact: true }).fill("raben");
  await expect(page).toHaveURL(/q=raben/);

  await page.getByRole("contentinfo").getByRole("link", { name: "Handbuch" }).click();
  await expect(page.getByRole("heading", { name: "Benutzerhandbuch" })).toBeVisible();

  // Sprung über das Inhaltsverzeichnis; die Zurück-Schaltfläche bleibt sichtbar.
  await page.getByRole("link", { name: "Tastenkürzel" }).click();
  await expect(page.getByRole("heading", { name: "Tastenkürzel" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "Zurück zur App" })).toBeInViewport();

  await page.getByRole("button", { name: "Zurück zur App" }).click();
  await expect(page).toHaveURL(/#\/\?q=raben/);
  await expect(page.getByLabel("Suche", { exact: true })).toHaveValue("raben");
});

test("Direkt aufgerufenes Handbuch führt zur Übersicht zurück", async ({ page }) => {
  await page.goto("/#/handbuch");
  await page.getByRole("button", { name: "Zurück zur App" }).click();
  await expect(page).toHaveURL(/\/(#\/)?$/); // Startseite, mit oder ohne „#/“
});

test("Der Text des Handbuchs steht in der Mitte des Fensters", async ({ page }) => {
  await page.goto("/#/handbuch");
  const viewport = page.viewportSize()!;
  const text = (await page.locator("article").boundingBox())!;
  expect(text.x + text.width / 2).toBeCloseTo(viewport.width / 2, -1);
  const back = (await page.getByRole("button", { name: "Zurück zur App" }).boundingBox())!;
  const heading = (await page.getByRole("heading", { name: "Benutzerhandbuch" }).boundingBox())!;
  expect(back.x).toBeCloseTo(heading.x, 0);
});
