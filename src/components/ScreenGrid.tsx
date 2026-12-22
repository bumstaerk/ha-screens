import type { CSSProperties } from "react";
import type { Layout, Settings } from "../../shared/screen";
import { CardView } from "../CardView";
import { themeProps } from "../screen/theme";

/**
 * Draws a saved screen in its theme. Same measurements as the builder's grid
 * (row height and gaps from the density), so a screen looks as it was
 * arranged. On phones the cards stack in reading order.
 */
export function ScreenGrid({ layout, settings, className = "" }: { layout: Layout; settings?: Settings; className?: string }) {
  const cards = [...layout.cards].sort((a, b) => a.y - b.y || a.x - b.x);
  const theme = themeProps(settings);
  return (
    <div className={`${theme.className} ${className}`} style={theme.style}>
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
    </div>
  );
}
