import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ObjectIndex } from "./objectIndex";
import { OBJECT_LINK_PREFIX, remarkObjectLinks } from "./remarkObjectLinks";

interface Props {
  markdown: string;
  index: ObjectIndex;
  /** Kartenwechsel nur, wenn das Ziel auf einer anderen Karte liegt. */
  onOpenObject: (id: string) => void;
}

const REMARK_PLUGINS = [remarkGfm, remarkObjectLinks];

/** Gerenderte Markdown-Notiz mit klickbaren Objekt-Links. */
export function NoteView({ markdown, index, onOpenObject }: Props) {
  const components: Components = {
    a({ href, children }) {
      if (href?.startsWith(OBJECT_LINK_PREFIX)) {
        const id = href.slice(OBJECT_LINK_PREFIX.length);
        const target = index.byId.get(id);
        if (!target) {
          const fallback = textOf(children);
          return (
            <span className="object-link dead" title="Das verlinkte Objekt wurde gelöscht.">
              {fallback || "gelöschtes Objekt"}
            </span>
          );
        }
        const mapName = index.mapsById.get(target.mapId)?.name;
        return (
          <a
            href={href}
            className="object-link"
            title={mapName ? `${target.name} – ${mapName}` : target.name}
            onClick={(e) => {
              e.preventDefault();
              onOpenObject(id);
            }}
          >
            {target.name}
          </a>
        );
      }
      return (
        <a href={href} target="_blank" rel="noreferrer">
          {children}
        </a>
      );
    },
  };

  if (!markdown.trim()) return <p className="muted">Noch keine Notiz.</p>;
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}

function textOf(children: unknown): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(textOf).join("");
  return "";
}
