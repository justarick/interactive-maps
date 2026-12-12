import type { Layer } from "../data/types";

interface Props {
  layers: Layer[];
  selected: string[];
  onChange: (layerIds: string[]) => void;
}

/** Ebenen-Auswahl; die letzte gewählte Ebene kann nicht abgewählt werden. */
export function LayerCheckboxes({ layers, selected, onChange }: Props) {
  return (
    <div className="layer-checkboxes">
      {layers.map((layer) => {
        const checked = selected.includes(layer.id);
        const isLast = checked && selected.length === 1;
        return (
          <label
            key={layer.id}
            title={isLast ? "Ein Objekt muss auf mindestens einer Ebene liegen." : undefined}
            className={isLast ? "locked" : ""}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={isLast}
              onChange={() =>
                onChange(
                  checked
                    ? selected.filter((id) => id !== layer.id)
                    : layers.filter((l) => l.id === layer.id || selected.includes(l.id)).map((l) => l.id),
                )
              }
            />
            {layer.name}
          </label>
        );
      })}
    </div>
  );
}
