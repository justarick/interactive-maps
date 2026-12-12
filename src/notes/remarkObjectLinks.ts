import { LINK_PATTERN } from "../domain/links";

/** URL-Präfix, unter dem Objekt-Links an die Link-Komponente übergeben werden. */
export const OBJECT_LINK_PREFIX = "#obj:";

interface Node {
  type: string;
  value?: string;
  url?: string;
  children?: Node[];
}

/**
 * remark-Plugin: wandelt [[ID|Name]] in Text-Knoten in Links (#obj:ID) um.
 * Code-Blöcke und Inline-Code sind eigene Knotentypen und bleiben unberührt.
 */
export function remarkObjectLinks() {
  return (tree: Node) => {
    transform(tree);
  };
}

function transform(node: Node) {
  if (!node.children) return;
  const next: Node[] = [];
  for (const child of node.children) {
    if (child.type === "text" && child.value) {
      next.push(...splitText(child.value));
    } else {
      // Keine Links in Links verschachteln.
      if (child.type !== "link") transform(child);
      next.push(child);
    }
  }
  node.children = next;
}

function splitText(text: string): Node[] {
  const out: Node[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_PATTERN)) {
    if (m.index > last) out.push({ type: "text", value: text.slice(last, m.index) });
    out.push({
      type: "link",
      url: OBJECT_LINK_PREFIX + m[1],
      // Rückfall-Name; die Link-Komponente zeigt den aktuellen Namen.
      children: [{ type: "text", value: m[2] || "" }],
    });
    last = m.index + m[0].length;
  }
  if (last === 0) return [{ type: "text", value: text }];
  if (last < text.length) out.push({ type: "text", value: text.slice(last) });
  return out;
}
