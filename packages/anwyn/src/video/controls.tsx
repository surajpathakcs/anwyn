import type { CSSProperties, ReactElement } from "react";
import { write } from "./clock";
import type { Film, FilmState } from "./film";
import { Timeline } from "./timeline";
import type { VideoLabels, VideoProps } from "./types";

const Icon = ({ d }: { d: string }): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={d} />
  </svg>
);
const SPEAKER = "M4 9.5v5h3.2L11.5 18V6L7.2 9.5z";
const ICONS = {
  loud: `${SPEAKER}M15 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4`,
  soft: `${SPEAKER}M15 9.2a4 4 0 0 1 0 5.6`,
  mute: `${SPEAKER}m15.5 9.8 4.4 4.4m0-4.4-4.4 4.4`,
  captions:
    "M5.5 6h13A1.5 1.5 0 0 1 20 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-9A1.5 1.5 0 0 1 5.5 6ZM7 14.5h4m2.5 0h3.5M7 11.2h2.5m2.5 0h5",
  full: "M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15",
  leave: "M9 4.5V9H4.5M19.5 9H15V4.5M15 19.5V15h4.5M4.5 15H9v4.5",
};

interface ControlsProps extends Pick<VideoProps, "src" | "crossOrigin" | "chapters" | "captions" | "previews"> {
  film: Film;
  state: FilmState;
  labels: VideoLabels;
  quiet: boolean;
  full: boolean;
  onCaptions: () => void;
  onFull: () => void;
}

export function Controls(props: ControlsProps): ReactElement {
  const { film, state, labels, quiet, full, captions = [], onCaptions, onFull } = props;
  const { playing, waiting, muted, volume, second, length } = state;
  const on = captions.find(({ lang }) => lang === state.captions);
  const loudness = muted ? 0 : volume;
  return (
    // A film's time runs from left to right in every language.
    <div className="anwyn-video-bar" dir="ltr">
      <button
        type="button"
        className="anwyn-video-toggle"
        aria-label={playing ? labels.pause : labels.play}
        data-anwyn-playing={playing || undefined}
        data-anwyn-waiting={waiting || undefined}
        onClick={film.toggle}
      >
        <i />
        <i />
      </button>
      <span className="anwyn-video-time" aria-hidden="true">
        {write(second, length)}
        <span> / {write(length)}</span>
      </span>
      <Timeline
        film={film}
        state={state}
        labels={labels}
        quiet={quiet}
        src={props.src}
        crossOrigin={props.crossOrigin}
        chapters={props.chapters}
        previews={props.previews}
      />
      <span className="anwyn-video-extras">
        <span className="anwyn-video-sound">
          <button type="button" aria-label={muted ? labels.unmute : labels.mute} onClick={() => film.setMuted(!muted)}>
            <Icon d={loudness === 0 ? ICONS.mute : loudness < 0.5 ? ICONS.soft : ICONS.loud} />
          </button>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(loudness * 100)}
            aria-label={labels.volume}
            style={{ "--share": loudness } as CSSProperties}
            onChange={(event) => film.setVolume(event.currentTarget.valueAsNumber / 100)}
            // The arrows are the slider's own here.
            onKeyDown={(event) => {
              if (event.key.startsWith("Arrow")) event.stopPropagation();
            }}
          />
        </span>
        {captions.length > 0 ? (
          <button
            type="button"
            aria-label={labels.captions(on?.label ?? null)}
            aria-pressed={!!on}
            onClick={onCaptions}
          >
            <Icon d={ICONS.captions} />
          </button>
        ) : null}
      </span>
      <button type="button" aria-label={full ? labels.leaveFull : labels.full} onClick={onFull}>
        <Icon d={full ? ICONS.leave : ICONS.full} />
      </button>
    </div>
  );
}
