import { useHass } from "../ha/HassProvider";
import { useHistory } from "../ha/history";
import { formatState, name } from "../ha/entities";
import { HistoryChart } from "../components/HistoryChart";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; hours: string; style: CardStyle };

function History({ options }: CardProps<Options>) {
  const { entities } = useHass();
  const e = entities[options.entityId];
  const points = useHistory(options.entityId, Number(options.hours) || 24);
  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick a sensor in the settings.</span></CardFrame>;

  return (
    <CardFrame style={options.style} className="card--chart">
      <span className="card-row">
        <span className="card-title">{name(e)}</span>
        <span className="card-mono">{formatState(e)}</span>
      </span>
      {points ? (
        <HistoryChart points={points} unit={e.attributes.unit_of_measurement as string | undefined} />
      ) : (
        <span className="card-meta">Loading history…</span>
      )}
    </CardFrame>
  );
}

export const historyCard = defineCard<Options>({
  type: "history",
  name: "History",
  group: "Data",
  description: "A sensor's value over time",
  size: { w: 6, h: 3 },
  minSize: { w: 3, h: 2 },
  defaults: { entityId: "", hours: "24", style: "tinted" },
  fields: [
    { key: "entityId", label: "Sensor", kind: "entity", domains: ["sensor"] },
    {
      key: "hours",
      label: "Period",
      kind: "select",
      choices: [
        { value: "6", label: "6 hours" },
        { value: "24", label: "24 hours" },
        { value: "72", label: "3 days" },
      ],
    },
  ],
  Component: History,
});
