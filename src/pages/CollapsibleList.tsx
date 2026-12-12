import type { ReactNode } from "react";

interface Props {
  summary: ReactNode;
  items: { key: string; content: ReactNode }[];
  defaultOpen?: boolean;
}

/** Ein-/ausklappbare Liste (z. B. betroffene Objekte in Bestätigungsdialogen). */
export function CollapsibleList({ summary, items, defaultOpen = false }: Props) {
  if (items.length === 0) return null;
  return (
    <details className="collapsible-list" open={defaultOpen}>
      <summary>{summary}</summary>
      <ul>
        {items.map((item) => (
          <li key={item.key}>{item.content}</li>
        ))}
      </ul>
    </details>
  );
}
