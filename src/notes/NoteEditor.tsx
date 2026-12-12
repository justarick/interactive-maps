import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";
import { markdown } from "@codemirror/lang-markdown";
import { RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";
import { useMemo, useRef } from "react";
import { formatLink, parseLinks } from "../domain/links";
import { KIND_LABELS, type ObjectIndex } from "./objectIndex";

interface Props {
  value: string;
  onChange: (value: string) => void;
  index: ObjectIndex;
  /** Das bearbeitete Objekt – taucht nicht in der Autovervollständigung auf. */
  selfId: string;
}

/** Markdown-Editor mit [[-Autovervollständigung; Links erscheinen als Namens-Chips. */
export function NoteEditor({ value, onChange, index, selfId }: Props) {
  // Erweiterungen nur einmal anlegen; aktuelle Daten kommen über die Ref.
  const indexRef = useRef(index);
  indexRef.current = index;

  const extensions = useMemo(
    () => [
      markdown(),
      EditorView.lineWrapping,
      autocompletion({ override: [linkCompletion(() => indexRef.current, selfId)] }),
      linkChips(() => indexRef.current),
    ],
    [selfId],
  );

  return (
    <CodeMirror
      className="note-editor"
      value={value}
      onChange={onChange}
      theme="dark"
      extensions={extensions}
      placeholder="Markdown … Mit [[ auf andere Marker/Areas verlinken."
      basicSetup={{ lineNumbers: false, foldGutter: false, highlightActiveLine: false }}
      minHeight="14rem"
    />
  );
}

/** Autovervollständigung nach "[[" über alle Objekte aller Karten. */
function linkCompletion(getIndex: () => ObjectIndex, selfId: string) {
  return (ctx: CompletionContext): CompletionResult | null => {
    const match = ctx.matchBefore(/\[\[[^\]|\n]*$/);
    if (!match) return null;
    const index = getIndex();
    const options: Completion[] = index.objects
      .filter((o) => o.id !== selfId)
      .map((o) => ({
        label: o.name,
        detail: `${KIND_LABELS[o.kind]} · ${index.mapsById.get(o.mapId)?.name ?? "?"}`,
        type: o.kind === "marker" ? "variable" : "class",
        apply: (view, _completion, from, to) => {
          // Automatisch eingefügte schließende Klammern mit ersetzen.
          const after = view.state.sliceDoc(to, to + 2);
          const end = to + (after.startsWith("]]") ? 2 : after.startsWith("]") ? 1 : 0);
          const insert = formatLink(o.id, o.name);
          view.dispatch({
            changes: { from: from - 2, to: end, insert },
            selection: { anchor: from - 2 + insert.length },
          });
        },
      }));
    return { from: match.from + 2, options, validFor: /^[^\]|\n]*$/ };
  };
}

class LinkChip extends WidgetType {
  constructor(
    readonly label: string,
    readonly dead: boolean,
  ) {
    super();
  }
  eq(other: LinkChip) {
    return other.label === this.label && other.dead === this.dead;
  }
  toDOM() {
    const el = document.createElement("span");
    el.className = `cm-object-link${this.dead ? " dead" : ""}`;
    el.textContent = this.label;
    el.title = this.dead ? "Das verlinkte Objekt wurde gelöscht." : "Verlinktes Objekt";
    return el;
  }
}

/** Ersetzt [[ID|Name]] im Editor durch einen nicht editierbaren Chip mit dem aktuellen Namen. */
function linkChips(getIndex: () => ObjectIndex) {
  const build = (view: EditorView): DecorationSet => {
    const builder = new RangeSetBuilder<Decoration>();
    const index = getIndex();
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.sliceDoc(from, to);
      for (const link of parseLinks(text)) {
        const target = index.byId.get(link.id);
        const label = target?.name ?? link.fallbackName ?? "gelöschtes Objekt";
        builder.add(
          from + link.from,
          from + link.to,
          Decoration.replace({ widget: new LinkChip(label, !target) }),
        );
      }
    }
    return builder.finish();
  };

  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = build(view);
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) this.decorations = build(update.view);
      }
    },
    {
      decorations: (v) => v.decorations,
      provide: (plugin) =>
        EditorView.atomicRanges.of((view) => view.plugin(plugin)?.decorations ?? Decoration.none),
    },
  );
}
