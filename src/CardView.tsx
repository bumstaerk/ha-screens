import type { Card } from "../shared/screen";
import { getCardType, optionsFor } from "./cards/registry";

/** Draws one card from a screen, or says what's wrong with it. */
export function CardView({ card, editing = false }: { card: Card; editing?: boolean }) {
  const t = getCardType(card.type);
  if (!t) return <div className="card card--outline"><span className="card-meta">Unknown card: {card.type}</span></div>;
  const { Component } = t;
  return <Component card={card} options={optionsFor(card, t)} editing={editing} />;
}
