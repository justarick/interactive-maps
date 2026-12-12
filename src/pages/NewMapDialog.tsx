import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { createMap } from "../data/maps";

export function NewMapDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [image, setImage] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [world, setWorld] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!image || !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const map = await createMap({ image, name, world });
      navigate(`/map/${map.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={submit} role="dialog" aria-label="Neue Karte">
        <h2>Neue Karte</h2>
        <label>
          Bild
          <input
            type="file"
            accept="image/*"
            required
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setImage(file);
              if (file && !name) setName(file.name.replace(/\.[^.]+$/, ""));
            }}
          />
        </label>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Welt
          <input value={world} onChange={(e) => setWorld(e.target.value)} placeholder="optional" />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" onClick={onClose} disabled={busy}>Abbrechen</button>
          <button type="submit" disabled={busy || !image || !name.trim()}>Anlegen</button>
        </div>
      </form>
    </div>
  );
}
