import { useEffect, useState } from "react";
import { defineCard, type CardProps } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { showDate: boolean };

function Clock({ options }: CardProps<Options>) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(t);
  }, []);
  return (
    <CardFrame style="outline" className="card--bare">
      <span className="clock-time">{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      {options.showDate && (
        <span className="card-meta">{now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</span>
      )}
    </CardFrame>
  );
}

export const clockCard = defineCard<Options>({
  type: "clock",
  name: "Clock",
  group: "At a glance",
  description: "The time, large, and the date",
  size: { w: 4, h: 2 },
  minSize: { w: 2, h: 1 },
  defaults: { showDate: true },
  fields: [{ key: "showDate", label: "Show the date", kind: "boolean" }],
  Component: Clock,
});
