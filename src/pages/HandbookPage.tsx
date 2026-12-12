import { ArrowLeft } from "lucide-static";
import { IconButton } from "./IconButton";
import { useEffect, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { useLocation, useNavigate } from "react-router-dom";
import remarkGfm from "remark-gfm";
import handbook from "../../docs/benutzerhandbuch.md?raw";
import { headingSlug } from "../domain/headings";

/** Navigationszustand, mit dem die App das Handbuch öffnet (für „Zurück zur App“). */
export interface HandbookState {
  fromApp?: boolean;
}

const REMARK_PLUGINS = [remarkGfm];

/** Das Benutzerhandbuch (docs/benutzerhandbuch.md) als Seite der App. */
export function HandbookPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as HandbookState | null;

  // Sprungziel aus der Adresse (z. B. /handbuch#datensicherung) anspringen.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.hash]);

  // Zurück über den Browser-Verlauf stellt Suche bzw. geöffnetes Objekt wieder her.
  const back = () => (state?.fromApp ? navigate(-1) : navigate("/"));

  const heading = (Tag: "h1" | "h2" | "h3" | "h4") =>
    function Heading({ children }: { children?: ReactNode }) {
      return <Tag id={headingSlug(textOf(children))}>{children}</Tag>;
    };

  const components: Components = {
    h1: heading("h1"),
    h2: heading("h2"),
    h3: heading("h3"),
    h4: heading("h4"),
    a({ href = "", children }) {
      if (href.startsWith("#")) {
        return (
          <a
            href={href}
            onClick={(e) => {
              e.preventDefault();
              // Ersetzen statt neuer Verlaufseintrag: „Zurück zur App“ bleibt ein Schritt.
              navigate({ hash: href }, { replace: true, state });
            }}
          >
            {children}
          </a>
        );
      }
      if (/^https?:/.test(href)) {
        return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
      }
      // Verweise auf andere Dateien des Projekts gibt es in der App nicht.
      return <span>{children}</span>;
    },
  };

  return (
    <div className="handbook-page">
      <header className="handbook-header">
        <div className="handbook-header-inner">
          <IconButton icon={ArrowLeft} label="Zurück zur App" onClick={back} />
        </div>
      </header>
      <article className="markdown handbook">
        <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={components}>
          {handbook}
        </ReactMarkdown>
      </article>
    </div>
  );
}

function textOf(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(textOf).join("");
  if (children && typeof children === "object" && "props" in children) {
    return textOf((children as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}
