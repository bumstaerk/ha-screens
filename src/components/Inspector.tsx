import { useId } from "react";
import type { Card, Settings } from "../../shared/screen";
import { accentChoices } from "../screen/theme";
import { useHass } from "../ha/HassProvider";
import { byName, domain, name } from "../ha/entities";
import { fieldsFor, optionsFor } from "../cards/registry";
import type { CardType, Field } from "../cards/types";

interface Props {
  card: Card;
  type: CardType;
  columns: number;
  onChange: (patch: Partial<Card>) => void;
  onRemove: () => void;
}

/** Settings for the selected card: its type's fields, then position and size. */
export function Inspector({ card, type, columns, onChange, onRemove }: Props) {
  const options = optionsFor(card, type);
  const setOption = (key: string, value: unknown) => onChange({ options: { ...card.options, [key]: value } });
  const min = type.minSize ?? { w: 1, h: 1 };

  return (
    <div className="inspector">
      <div>
        <div className="muted small">Selected card</div>
        <div className="inspector-title">{type.name}</div>
      </div>

      {fieldsFor(type).map((f) => (
        <FieldInput key={f.key} field={f} value={options[f.key]} onChange={(v) => setOption(f.key, v)} />
      ))}

      <fieldset className="size-fields">
        <legend>Position and size</legend>
        <NumberField label="Column" value={card.x + 1} min={1} max={columns - card.w + 1} onChange={(v) => onChange({ x: v - 1 })} />
        <NumberField label="Row" value={card.y + 1} min={1} max={99} onChange={(v) => onChange({ y: v - 1 })} />
        <NumberField label="Width" value={card.w} min={min.w} max={columns - card.x} onChange={(w) => onChange({ w })} />
        <NumberField label="Height" value={card.h} min={min.h} max={12} onChange={(h) => onChange({ h })} />
      </fieldset>

      <span className="spacer" />
      <button type="button" className="danger" onClick={onRemove}>
        Remove card
      </button>
    </div>
  );
}

function NumberField(props: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="field field--small">
      <span>{props.label}</span>
      <input
        type="number"
        value={props.value}
        min={props.min}
        max={props.max}
        onChange={(e) => {
          const v = Math.round(Number(e.target.value));
          if (Number.isFinite(v)) props.onChange(Math.min(props.max, Math.max(props.min, v)));
        }}
      />
    </label>
  );
}

function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  const { entities, registry } = useHass();
  const listId = useId();

  switch (field.kind) {
    case "boolean":
      return (
        <label className="check">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
      );
    case "text":
      return (
        <label className="field">
          <span>{field.label}</span>
          <input value={String(value ?? "")} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
        </label>
      );
    case "select":
      return (
        <label className="field">
          <span>{field.label}</span>
          <select value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
            {field.choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      );
    case "area":
      return (
        <label className="field">
          <span>{field.label}</span>
          <select value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
            <option value="">Pick a room…</option>
            {registry.areas.map((a) => (
              <option key={a.area_id} value={a.area_id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      );
    case "entities": {
      const ids = Array.isArray(value) ? (value as string[]) : [];
      const list = Object.values(entities)
        .filter((e) => !field.domains || field.domains.includes(domain(e)))
        .filter((e) => !ids.includes(e.entity_id) && !registry.hidden.has(e.entity_id))
        .sort(byName);
      return (
        <div className="field">
          <span>{field.label}</span>
          {ids.length > 0 && (
            <ul className="chips">
              {ids.map((id) => (
                <li key={id}>
                  <span className="ellipsis">{entities[id] ? name(entities[id]) : id}</span>
                  <button type="button" aria-label={`Remove ${id}`} onClick={() => onChange(ids.filter((x) => x !== id))}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            list={listId}
            placeholder="Add: search by name or entity ID"
            aria-label={`Add to ${field.label}`}
            onChange={(e) => {
              const id = e.target.value.trim();
              if (entities[id]) {
                onChange([...ids, id]);
                e.target.value = "";
              }
            }}
          />
          <datalist id={listId}>
            {list.map((e) => (
              <option key={e.entity_id} value={e.entity_id}>
                {name(e)}
              </option>
            ))}
          </datalist>
          {field.hint && <span className="muted small">{field.hint}</span>}
        </div>
      );
    }
    case "entity": {
      // A search box over the entities (a <select> of hundreds is unusable).
      const list = Object.values(entities)
        .filter((e) => !field.domains || field.domains.includes(domain(e)))
        .filter((e) => !registry.hidden.has(e.entity_id))
        .sort(byName);
      return (
        <label className="field">
          <span>{field.label}</span>
          <input
            list={listId}
            value={String(value ?? "")}
            placeholder="Search by name or entity ID"
            onChange={(e) => onChange(e.target.value.trim())}
          />
          <datalist id={listId}>
            {list.map((e) => (
              <option key={e.entity_id} value={e.entity_id}>
                {name(e)}
              </option>
            ))}
          </datalist>
          {typeof value === "string" && value && !entities[value] && <span className="error small">No entity with that ID.</span>}
        </label>
      );
    }
  }
}

/** Settings for the whole screen, shown when no card is selected. */
export function ScreenSettings({ settings, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
  return (
    <div className="inspector">
      <div>
        <div className="muted small">Nothing selected</div>
        <div className="inspector-title">Screen</div>
      </div>
      <fieldset className="segmented">
        <legend>Theme</legend>
        {(["dark", "light"] as const).map((t) => (
          <label key={t}>
            <input type="radio" name="theme" checked={settings.theme === t} onChange={() => onChange({ ...settings, theme: t })} />
            {t === "dark" ? "Dark" : "Light"}
          </label>
        ))}
      </fieldset>
      <fieldset className="swatches">
        <legend>Accent</legend>
        {accentChoices.map((a) => (
          <label key={a.value} title={a.label}>
            <input
              type="radio"
              name="accent"
              checked={settings.accent === a.value}
              onChange={() => onChange({ ...settings, accent: a.value as Settings["accent"] })}
            />
            <span className="swatch" style={{ background: a.swatch }} />
            <span className="visually-hidden">{a.label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="segmented">
        <legend>Density</legend>
        {(["comfortable", "compact"] as const).map((d) => (
          <label key={d}>
            <input type="radio" name="density" checked={settings.density === d} onChange={() => onChange({ ...settings, density: d })} />
            {d === "comfortable" ? "Comfortable" : "Compact"}
          </label>
        ))}
      </fieldset>
      <p className="muted small">Select a card to change its settings.</p>
    </div>
  );
}
