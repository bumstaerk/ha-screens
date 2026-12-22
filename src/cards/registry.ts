import type { Card } from "../../shared/screen";
import type { CardType, Field } from "./types";
import { clockCard } from "./ClockCard";
import { headingCard } from "./HeadingCard";
import { roomCard } from "./RoomCard";
import { entityCard } from "./EntityCard";
import { sceneCard } from "./SceneCard";
import { historyCard } from "./HistoryCard";

/** Every card type a screen can use. Add a new one here. */
export const cardTypes: CardType[] = [clockCard, headingCard, roomCard, entityCard, sceneCard, historyCard];

const byType = new Map(cardTypes.map((c) => [c.type, c]));
export const getCardType = (type: string) => byType.get(type);

/** Every card with a `style` option gets this field in the inspector. */
export const styleField: Field = {
  key: "style",
  label: "Style",
  kind: "select",
  choices: [
    { value: "outline", label: "Outline" },
    { value: "tinted", label: "Tinted" },
    { value: "solid", label: "Solid" },
  ],
};

export const fieldsFor = (t: CardType): Field[] => ("style" in t.defaults ? [...t.fields, styleField] : t.fields);

/** A card's options with its type's defaults filled in. */
export const optionsFor = (card: Card, t: CardType) => ({ ...t.defaults, ...card.options });
