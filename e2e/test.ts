import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

/** Schlüssel aus src/pages/useStartOfWork.ts: „dieser Tab wurde schon begrüßt“. */
export const GREETED_KEY = "interactive-maps.greeted";

/**
 * Gemeinsame Ausgangslage für alle Tests: Der Tab gilt als begrüßt, damit der
 * Willkommens-Dialog nicht stört. Tests des Dialogs schalten das mit
 * `test.use({ greeted: false })` ab.
 */
export const test = base.extend<{ greeted: boolean }>({
  greeted: [true, { option: true }],
  page: async ({ page, greeted }, use) => {
    if (greeted) {
      await page.addInitScript((key) => sessionStorage.setItem(key, "1"), GREETED_KEY);
    }
    await use(page);
  },
});
