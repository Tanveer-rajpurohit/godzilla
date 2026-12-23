import { useState } from "react";
import { type Item, send } from "./backend";
import { guideFor } from "./content/exercises";
import { isHeld, unit } from "./content/levels";
import { Dialog } from "./Dialog";
import { Figure } from "./Figure";

interface Props {
  item: Item;
  /** Start with the video already playing. */
  video?: boolean;
  onClose: () => void;
}

const minutes = (seconds: number) => (seconds % 60 === 0 ? `${seconds / 60} minute${seconds === 60 ? "" : "s"}` : `${seconds} seconds`);

export function Guide({ item, video = false, onClose }: Props) {
  const [playing, setPlaying] = useState(video);
  const guide = guideFor(item.exercise, item.level);
  const id = new URL(guide.video).searchParams.get("v");
  const amount = `${item.low} to ${item.high} ${unit(item.exercise)}`;

  return (
    <Dialog title={guide.name} onClose={onClose}>
      {playing ? (
        <iframe
          key={id}
          className="video"
          title={`${guide.name} video`}
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
          allow="autoplay; encrypted-media; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <Figure exercise={item.exercise} />
      )}
      <div className="pair">
        <button type="button" className="main" onClick={() => setPlaying(!playing)}>
          {playing ? "Show the figure" : `Watch video, ${guide.length}`}
        </button>
        <button type="button" className="link" onClick={() => void send("open_link", { url: guide.video })}>
          Open in YouTube
        </button>
      </div>
      <p className="quiet">Video by {guide.by}. Needs internet.</p>

      <h3>How to do it</h3>
      <ul className="tips">
        {guide.tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>

      <h3>
        What {item.sets} × {item.low} to {item.high} means
      </h3>
      <p>
        {isHeld(item.exercise) ? "Hold" : "Do"} {amount}. That is one set. {item.sets > 1 ? `Rest ${minutes(item.restSeconds)}, then do it again until you have ${item.sets} sets.` : "One set is all you need today."}
      </p>
      <p>{isHeld(item.exercise) ? "Stop when your form starts to slip." : "A rep is one full movement. Stop when you could still do one or two good ones."}</p>
    </Dialog>
  );
}
