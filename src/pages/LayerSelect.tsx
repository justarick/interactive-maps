import type { Layer } from "../data/types";

interface Props {
  layers: Layer[];
  value: string;
  onChange: (layerId: string) => void;
}

/** Auswahl der einen Ebene eines Objekts (ADR 0011). */
export function LayerSelect({ layers, value, onChange }: Props) {
  return (
    <label>
      Ebene
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {layers.map((layer) => (
          <option key={layer.id} value={layer.id}>{layer.name}</option>
        ))}
      </select>
    </label>
  );
}
