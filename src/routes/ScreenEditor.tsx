import { useEffect, useMemo, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router";
import GridLayout, { type Layout } from "react-grid-layout";
import { useWidth } from "../screen/useWidth";
import type { Card, Settings } from "../../shared/screen";
import { useScreens } from "../ha/screens";
import { cardTypes, getCardType } from "../cards/registry";
import type { CardType } from "../cards/types";
import { CardView } from "../CardView";
import { Inspector, ScreenSettings } from "../components/Inspector";
import { DENSITY, themeProps } from "../screen/theme";
import { NotFound } from "./Room";

const COLUMNS = 12;
const GROUPS = ["At a glance", "Control", "Data"] as const;

interface Draft {
  name: string;
  cards: Card[];
  settings: Settings;
}

export function ScreenEditor() {
  const { slug } = useParams();
  const { screens, error, update } = useScreens();
  const navigate = useNavigate();
  const screen = screens?.find((s) => s.slug === slug);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [canvasRef, width] = useWidth<HTMLDivElement>();

  // Start from the saved screen, and again only when another screen is opened.
  const [draftFor, setDraftFor] = useState<string | null>(null);
  useEffect(() => {
    if (screen && draftFor !== screen.id) {
      setDraft({ name: screen.name, cards: screen.layout.cards, settings: screen.settings });
      setDraftFor(screen.id);
      setSelected(null);
    }
  }, [screen, draftFor]);

  const dirty = useMemo(
    () =>
      !!screen &&
      !!draft &&
      JSON.stringify([draft.name, draft.cards, draft.settings]) !== JSON.stringify([screen.name, screen.layout.cards, screen.settings]),
    [screen, draft],
  );

  // Ask before leaving with unsaved changes, in the app and for the browser.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (confirm("Leave without saving? Your changes to this screen will be lost.")) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (error) return <p className="error">Couldn't load screens: {error}</p>;
  if (!screens) return <p className="muted">Loading…</p>;
  if (!screen) return <NotFound what="screen" />;
  if (!draft) return null;

  const setCards = (fn: (cards: Card[]) => Card[]) => setDraft((d) => d && { ...d, cards: fn(d.cards) });
  const patchCard = (id: string, patch: Partial<Card>) =>
    setCards((cards) => cards.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  function addCard(t: CardType) {
    const id = crypto.randomUUID().slice(0, 8);
    const bottom = Math.max(0, ...draft!.cards.map((c) => c.y + c.h));
    setCards((cards) => [...cards, { id, type: t.type, x: 0, y: bottom, w: t.size.w, h: t.size.h, options: { ...t.defaults } }]);
    setSelected(id);
  }

  function onLayoutChange(layout: Layout) {
    const pos = new Map(layout.map((l) => [l.i, l]));
    setCards((cards) => {
      let changed = false;
      const next = cards.map((c) => {
        const l = pos.get(c.id);
        if (!l || (l.x === c.x && l.y === c.y && l.w === c.w && l.h === c.h)) return c;
        changed = true;
        return { ...c, x: l.x, y: l.y, w: l.w, h: l.h };
      });
      return changed ? next : cards;
    });
  }

  async function save() {
    if (!draft!.name.trim()) return setSaveError("Give the screen a name.");
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await update(screen!.id, {
        name: draft!.name.trim(),
        layout: { columns: COLUMNS, cards: draft!.cards },
        settings: draft!.settings,
      });
      setDraft({ name: saved.name, cards: saved.layout.cards, settings: saved.settings });
      if (saved.slug !== slug) navigate(`/screens/${saved.slug}/edit`, { replace: true });
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const layout: Layout = draft.cards.map((c) => {
    const t = getCardType(c.type);
    return { i: c.id, x: c.x, y: c.y, w: c.w, h: c.h, minW: t?.minSize?.w ?? 1, minH: t?.minSize?.h ?? 1 };
  });
  const selectedCard = draft.cards.find((c) => c.id === selected);
  const selectedType = selectedCard && getCardType(selectedCard.type);
  const grid = DENSITY[draft.settings.density];
  const theme = themeProps(draft.settings);
  const q = search.trim().toLowerCase();
  const found = (t: CardType) => !q || `${t.name} ${t.description}`.toLowerCase().includes(q);

  return (
    <div className="editor">
      <div className="editor-bar">
        <label className="editor-name">
          <span className="visually-hidden">Screen name</span>
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={80} />
        </label>
        {dirty && <span className="badge badge--warn">Unsaved changes</span>}
        {saveError && <span className="error small">{saveError}</span>}
        <span className="spacer" />
        <Link className="button" to={`/screens/${screen.slug}`}>
          {dirty ? "Leave" : "Done"}
        </Link>
        <button type="button" className="primary" onClick={save} disabled={!dirty || saving}>
          {saving ? "Saving…" : "Save screen"}
        </button>
      </div>

      <div className="editor-body">
        <aside className="library" aria-label="Cards">
          <label className="field">
            <span>Find a card</span>
            <input type="search" value={search} placeholder="Light, weather, media…" onChange={(e) => setSearch(e.target.value)} />
          </label>
          {GROUPS.filter((g) => cardTypes.some((t) => t.group === g && found(t))).map((g) => (
            <div key={g} className="library-group">
              <h2>{g}</h2>
              {cardTypes
                .filter((t) => t.group === g && found(t))
                .map((t) => (
                  <button key={t.type} type="button" className="library-item" onClick={() => addCard(t)} title={t.description}>
                    <span>{t.name}</span>
                    <span className="mono small muted">
                      {t.size.w}×{t.size.h}
                    </span>
                  </button>
                ))}
            </div>
          ))}
          <p className="muted small">Click a card to add it at the bottom, then drag it into place. Drag its corner to resize.</p>
        </aside>

        <div
          className={`editor-canvas ${theme.className}`}
          style={theme.style}
          ref={canvasRef}
          onPointerDown={(e) => e.target === e.currentTarget && setSelected(null)}
        >
          {draft.cards.length === 0 && <p className="muted editor-empty">Add a card from the list on the left.</p>}
          {width > 0 && (
            <GridLayout
              layout={layout}
              width={width}
              gridConfig={{ cols: COLUMNS, rowHeight: grid.rowHeight, margin: [grid.gap, grid.gap], containerPadding: [grid.gap, grid.gap] }}
              dragConfig={{ enabled: true, enableUserSelectHack: false }}
              resizeConfig={{ enabled: true, handles: ["se"], enableUserSelectHack: false }}
              onLayoutChange={onLayoutChange}
            >
              {draft.cards.map((c) => (
                <div
                  key={c.id}
                  className={`grid-item ${c.id === selected ? "is-selected" : ""}`}
                  // Pointer, not mouse: the drag library replaces this element's onMouseDown.
                  onPointerDownCapture={() => setSelected(c.id)}
                >
                  <div className="grid-item-card">
                    <CardView card={c} editing />
                  </div>
                  {c.id === selected && (
                    <span className="grid-item-label">
                      {getCardType(c.type)?.name ?? c.type} · {c.w} × {c.h}
                    </span>
                  )}
                </div>
              ))}
            </GridLayout>
          )}
        </div>

        <aside className="inspector-panel" aria-label="Selected card">
          {selectedCard && selectedType ? (
            <Inspector
              card={selectedCard}
              type={selectedType}
              columns={COLUMNS}
              onChange={(patch) => patchCard(selectedCard.id, patch)}
              onRemove={() => {
                setCards((cards) => cards.filter((c) => c.id !== selectedCard.id));
                setSelected(null);
              }}
            />
          ) : (
            <ScreenSettings settings={draft.settings} onChange={(settings) => setDraft({ ...draft, settings })} />
          )}
        </aside>
      </div>
    </div>
  );
}
