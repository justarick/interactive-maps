import { describe, expect, it } from "vitest";
import { noteToDescription } from "./legacyNotes";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("noteToDescription", () => {
  it("ersetzt Notiz-Links durch ihren Namen", () => {
    expect(noteToDescription(`Weg zum [[${A}|Hafen]] im Osten.`)).toBe("Weg zum Hafen im Osten.");
  });

  it("entfernt Links ohne Namen", () => {
    expect(noteToDescription(`Siehe [[${B}]].`)).toBe("Siehe .");
  });

  it("lässt alles andere wörtlich stehen, auch Markdown und Zeilenumbrüche", () => {
    const note = "# Burg\n\n**Alt** und [[Rabenfels]]\n- Punkt";
    expect(noteToDescription(note)).toBe(note);
  });
});
