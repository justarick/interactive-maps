// IndexedDB-Implementierung für Node, damit src/data/ ohne Browser testbar ist.
import "fake-indexeddb/auto";
import { beforeEach } from "vitest";
import { db } from "../data/db";

// Jeder Test startet mit leerer Datenbank.
beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});
