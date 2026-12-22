import type { CSSProperties } from "react";
import type { Layout } from "../../shared/screen";
import { CardView } from "../CardView";

/**
 * Draws a saved screen. The same measurements as the builder's grid (row
 * height, gaps, padding), so a screen looks as it was arranged. On phones
 * the cards stack in reading order.
 */
export function ScreenGrid({ layout }: { layout: Layout }) {
  const cards = [...layout.cards].sort((a, b) => a.y - b.y || a.x - b.x);
  return (
    <div className="screen-grid" style={{ "--cols": layout.columns } as CSSProperties}>
      {cards.map((c) => (
        <div
          key={c.id}
          className="screen-cell"
          style={{ "--x": c.x + 1, "--y": c.y + 1, "--w": c.w, "--h": c.h } as CSSProperties}
        >
          <CardView card={c} />
        </div>
      ))}
    </div>
  );
}

/** Grid measurements shared with the builder (react-grid-layout). */
export const GRID = { rowHeight: 72, margin: 12 } as const;
