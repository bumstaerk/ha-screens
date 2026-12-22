import { useEffect, useState } from "react";
import type { HassEntity } from "home-assistant-js-websocket";
import { useHass } from "../ha/HassProvider";
import { name } from "../ha/entities";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; forecast: boolean; style: CardStyle };

interface Forecast {
  datetime: string;
  condition?: string;
  temperature?: number;
  templow?: number;
  precipitation?: number;
}

const CONDITIONS: Record<string, string> = {
  "clear-night": "Clear",
  cloudy: "Cloudy",
  exceptional: "Extreme weather",
  fog: "Fog",
  hail: "Hail",
  lightning: "Thunder",
  "lightning-rainy": "Thunder and rain",
  partlycloudy: "Partly cloudy",
  pouring: "Heavy rain",
  rainy: "Rain",
  snowy: "Snow",
  "snowy-rainy": "Sleet",
  sunny: "Sunny",
  windy: "Windy",
  "windy-variant": "Windy and cloudy",
};
export const conditionLabel = (c?: string) => (c ? (CONDITIONS[c] ?? c) : "");

const round = (n: unknown) => (typeof n === "number" ? `${Math.round(n)}°` : "–");

/** HA sends forecasts only on request: daily if the integration has them, else hourly. */
function useForecast(e: HassEntity | undefined, enabled: boolean) {
  const { conn } = useHass();
  const [forecast, setForecast] = useState<Forecast[] | null>(null);
  const features = Number(e?.attributes.supported_features ?? 0);
  const type = features & 1 ? "daily" : features & 2 ? "hourly" : features & 4 ? "twice_daily" : null;
  const id = e?.entity_id;

  useEffect(() => {
    if (!enabled || !id || !type) return setForecast(null);
    let unsub: (() => Promise<void>) | undefined;
    let gone = false;
    conn
      .subscribeMessage<{ forecast: Forecast[] | null }>((msg) => setForecast(msg.forecast ?? []), {
        type: "weather/subscribe_forecast",
        forecast_type: type,
        entity_id: id,
      })
      .then((u) => {
        if (gone) u();
        else unsub = u;
      })
      .catch(() => setForecast(null));
    return () => {
      gone = true;
      unsub?.();
    };
  }, [conn, id, type, enabled]);
  return { forecast, daily: type !== "hourly" };
}

function Weather({ options, card }: CardProps<Options>) {
  const { entities } = useHass();
  const e = entities[options.entityId];
  const { forecast, daily } = useForecast(e, options.forecast);
  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick a weather entity in the settings.</span></CardFrame>;

  const today = forecast?.[0];
  const next = (forecast ?? []).slice(daily ? 1 : 0, Math.max(2, card.w - 1));
  return (
    <CardFrame style={options.style} className="card--weather">
      <span className="card-row">
        <span className="card-label">{name(e)}</span>
        {today?.temperature !== undefined && daily && (
          <span className="card-mono small">
            {round(today.temperature)} / {round(today.templow)}
          </span>
        )}
      </span>
      <span>
        <span className="card-value">{round(e.attributes.temperature)}</span>
        <span className="card-meta block">
          {conditionLabel(e.state)}
          {e.attributes.humidity !== undefined && ` · Humidity ${e.attributes.humidity} %`}
        </span>
      </span>
      {card.h >= 3 && next.length > 0 && (
        <span className="forecast">
          {next.map((f) => (
            <span key={f.datetime} className="forecast-item">
              <span className="muted small">
                {new Date(f.datetime).toLocaleString([], daily ? { weekday: "short" } : { hour: "2-digit" })}
              </span>
              <span className="card-mono">{round(f.temperature)}</span>
              <span className="muted small">{conditionLabel(f.condition)}</span>
            </span>
          ))}
        </span>
      )}
    </CardFrame>
  );
}

export const weatherCard = defineCard<Options>({
  type: "weather",
  name: "Weather",
  group: "At a glance",
  description: "Temperature and conditions outside; the forecast when tall enough",
  size: { w: 3, h: 2 },
  minSize: { w: 2, h: 2 },
  defaults: { entityId: "", forecast: true, style: "outline" },
  fields: [
    { key: "entityId", label: "Weather entity", kind: "entity", domains: ["weather"] },
    { key: "forecast", label: "Show the forecast (3 rows or taller)", kind: "boolean" },
  ],
  Component: Weather,
});
