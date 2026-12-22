import { useState, type FormEvent } from "react";
import { useScreens } from "../ha/screens";

/** Saved screens: create, list and delete. The builder comes next. */
export function Screens() {
  const { screens, error, create, remove } = useScreens();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setFormError("Give the screen a name.");
    setBusy(true);
    try {
      await create(name.trim());
      setName("");
      setFormError(null);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Screens</h1>
      <p className="muted">Screens are saved on the ha-screens server and shared by everyone who logs in.</p>

      <form className="create" onSubmit={onCreate}>
        <label>
          <span>New screen</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Living room tablet" maxLength={80} />
        </label>
        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create screen"}
        </button>
      </form>
      {formError && <p className="error">{formError}</p>}

      <h2>Saved</h2>
      {error ? (
        <p className="error">Couldn't load screens: {error}</p>
      ) : screens === null ? (
        <p className="muted">Loading…</p>
      ) : screens.length === 0 ? (
        <p className="muted">No screens yet.</p>
      ) : (
        <ul className="rows">
          {screens.map((s) => (
            <li key={s.id}>
              <span className="row-main">
                <span className="tile-name">{s.name}</span>
                <span className="muted">
                  <code>/{s.slug}</code> · {s.layout.cards.length} card{s.layout.cards.length === 1 ? "" : "s"} · changed{" "}
                  {new Date(s.updatedAt).toLocaleString()}
                </span>
              </span>
              <button
                className="danger"
                onClick={() => confirm(`Delete "${s.name}"? This can't be undone.`) && remove(s.id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
