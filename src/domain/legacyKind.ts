/**
 * Nur für alte Daten: Bis Schema 6 und Export-Format 4 hießen Regionen intern „area“ (ADR 0021).
 * Wird bei der Migration auf Schema 7 und beim Import älterer Exporte angewandt.
 */
export function legacyKind(kind: string): string {
  return kind === "area" ? "region" : kind;
}
