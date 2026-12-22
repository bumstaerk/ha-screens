import type { Card } from "../../shared/screen";
import type { CardType, Field } from "./types";
import { clockCard } from "./ClockCard";
import { weatherCard } from "./WeatherCard";
import { alertsCard } from "./AlertsCard";
import { headingCard } from "./HeadingCard";
import { roomCard } from "./RoomCard";
import { lightCard } from "./LightCard";
import { entityCard } from "./EntityCard";
import { sceneCard } from "./SceneCard";
import { thermostatCard } from "./ThermostatCard";
import { historyCard } from "./HistoryCard";
import { energyCard } from "./EnergyCard";
import { mediaCard } from "./MediaCard";

/** Every card type a screen can use, in the builder's order. Add a new one here. */
export const cardTypes: CardType[] = [
  clockCard,
  weatherCard,
  alertsCard,
  headingCard,
  roomCard,
  lightCard,
  entityCard,
  sceneCard,
  thermostatCard,
  historyCard,
  energyCard,
  mediaCard,
];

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
