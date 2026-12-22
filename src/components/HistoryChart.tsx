import type { Point } from "../ha/history";

/** A line chart for numeric history, drawn as plain SVG. */
export function HistoryChart({ points, unit }: { points: Point[]; unit?: string }) {
  const values = points.map((p) => Number(p.state)).filter((v) => !Number.isNaN(v));
  const numeric = points.filter((p) => !Number.isNaN(Number(p.state)));
  if (numeric.length < 2) return <p className="muted">Not enough history to draw.</p>;

  const W = 600;
  const H = 160;
  const t0 = numeric[0].time;
  const t1 = Date.now();
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (t: number) => ((t - t0) / (t1 - t0)) * W;
  const y = (v: number) => H - ((v - min) / span) * (H - 16) - 8;

  // Step line: a state holds until the next change, then extends to now.
  let d = "";
  numeric.forEach((p, i) => {
    const v = y(Number(p.state));
    d += i === 0 ? `M${x(p.time)},${v}` : `H${x(p.time)}V${v}`;
  });
  d += `H${W}`;

  const fmt = (v: number) => `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })}${unit ? ` ${unit}` : ""}`;
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="History">
        <path d={`${d}V${H}H0Z`} className="chart-area" />
        <path d={d} className="chart-line" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>
        <span>Low {fmt(min)}</span>
        <span>High {fmt(max)}</span>
      </figcaption>
    </figure>
  );
}
