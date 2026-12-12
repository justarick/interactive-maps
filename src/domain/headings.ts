/**
 * Anker einer Überschrift wie bei GitHub: klein, Satzzeichen entfernt, Leerzeichen → „-“.
 * Umlaute bleiben erhalten (z. B. „Ebene löschen“ → „ebene-löschen“).
 */
export function headingSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/g, "-");
}
