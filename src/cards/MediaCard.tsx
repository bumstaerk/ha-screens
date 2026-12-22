import { useHass } from "../ha/HassProvider";
import { isUnavailable, name } from "../ha/entities";
import { useNow } from "../ha/time";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; style: CardStyle };

const clock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return `${h ? `${h}:` : ""}${h ? String(m).padStart(2, "0") : m}:${String(sec).padStart(2, "0")}`;
};

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** What a media player is playing: cover, title, where it's at, play/pause. */
function Media({ options, editing }: CardProps<Options>) {
  const { entities, callService, conn } = useHass();
  const now = useNow(1000);
  const e = entities[options.entityId];
  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick a media player in the settings.</span></CardFrame>;

  const a = e.attributes;
  const playing = e.state === "playing";
  const idle = ["off", "idle", "standby", "unavailable", "unknown"].includes(e.state);
  const title = (a.media_title as string | undefined) ?? (idle ? "Nothing playing" : "");
  const by = (a.media_series_title ?? a.media_artist ?? a.media_album_name) as string | undefined;

  let position = a.media_position as number | undefined;
  if (position !== undefined && playing && a.media_position_updated_at)
    position += (now - new Date(a.media_position_updated_at as string).getTime()) / 1000;
  const where = position !== undefined ? `${playing ? "Playing" : "Paused"} at ${clock(position)}` : playing ? "Playing" : idle ? "" : "Paused";

  // Covers are served by HA; relative to HA's address.
  const hassUrl = (conn.options.auth as { data?: { hassUrl?: string } } | undefined)?.data?.hassUrl ?? location.origin;
  const picture = a.entity_picture as string | undefined;

  return (
    <CardFrame style={options.style} on={playing} unavailable={isUnavailable(e)} className="card--media">
      <span className="cover" aria-hidden="true">
        {picture && <img src={new URL(picture, hassUrl).href} alt="" />}
      </span>
      <span className="media-text">
        <span className="card-meta">
          {name(e)}
          {a.app_name ? ` · ${a.app_name}` : ""}
        </span>
        <span className="card-title ellipsis">{title}</span>
        <span className="card-meta ellipsis">{[by, where].filter(Boolean).join(" · ")}</span>
      </span>
      {!idle && (
        <button
          type="button"
          className="round-button"
          aria-label={playing ? "Pause" : "Play"}
          disabled={editing}
          onClick={() => callService("media_player", "media_play_pause", {}, e.entity_id)}
        >
          <Icon d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z"} />
        </button>
      )}
    </CardFrame>
  );
}

export const mediaCard = defineCard<Options>({
  type: "media",
  name: "Media",
  group: "Data",
  description: "What a TV or speaker is playing, with play and pause",
  size: { w: 4, h: 2 },
  minSize: { w: 3, h: 1 },
  defaults: { entityId: "", style: "tinted" },
  fields: [{ key: "entityId", label: "Media player", kind: "entity", domains: ["media_player"] }],
  Component: Media,
});
