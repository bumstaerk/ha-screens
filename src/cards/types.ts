import type { ComponentType } from "react";
import type { Card } from "../../shared/screen";

/** How a card looks: the three styles from the design (Outline, Tinted, Solid). */
export type CardStyle = "outline" | "tinted" | "solid";

/** A setting in the builder's inspector. */
export type Field =
  | { key: string; label: string; kind: "text"; placeholder?: string }
  | { key: string; label: string; kind: "boolean" }
  | { key: string; label: string; kind: "select"; choices: { value: string; label: string }[] }
  | { key: string; label: string; kind: "area" }
  | { key: string; label: string; kind: "entity"; domains?: string[] }
  | { key: string; label: string; kind: "entities"; domains?: string[]; hint?: string };

export interface CardProps<O> {
  card: Card;
  options: O;
  /** True in the builder: the card shows live data but doesn't act on taps. */
  editing: boolean;
}

export interface CardType<O extends Record<string, unknown> = Record<string, unknown>> {
  type: string;
  name: string;
  group: "At a glance" | "Control" | "Data";
  description: string;
  size: { w: number; h: number };
  minSize?: { w: number; h: number };
  defaults: O;
  fields: Field[];
  Component: ComponentType<CardProps<O>>;
}

/** Keeps each card's options typed while the registry holds them all. */
export const defineCard = <O extends Record<string, unknown>>(card: CardType<O>) => card as unknown as CardType;
